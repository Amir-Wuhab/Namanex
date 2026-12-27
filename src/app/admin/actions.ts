"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { checked, dbError, isUuid, text } from "@/lib/form";
import { cohortStatus } from "@/lib/labels";
import { PUBLIC_TAG } from "@/lib/public-data";
import { siteUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationOverview, FormState } from "@/lib/types";
import { contentTypes } from "./content-config";

const refresh = () => revalidatePath("/admin", "layout");
const badId = { error: "Something is missing from this form. Reload the page and try again." };

const decisions: Record<string, { done: string; subject: string; body: string }> = {
  accepted: { done: "Accepted.", subject: "You have a place at NamaNex", body: `Congratulations. You have been accepted. Sign in to see the next step: ${siteUrl}/dashboard` },
  waitlisted: { done: "Waitlisted.", subject: "Your NamaNex application", body: "All places are taken for now, so we have placed you on the waiting list. We will contact you if a place opens." },
  declined: { done: "Declined.", subject: "Your NamaNex application", body: "Thank you for applying. We cannot offer you a place this time. You are welcome to apply to a later cohort." },
};

export async function decideApplication(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id", 40), intent = text(form, "intent", 20);
  if (!isUuid(id) || !Object.hasOwn(decisions, intent)) return badId;
  const supabase = await createClient();
  const { data: before } = await supabase.from("application_overview").select("*").eq("id", id).single();
  const app = before as ApplicationOverview | null;
  if (!app) return { error: "This application was not found." };
  if (app.status === intent) return { ok: "No change. That was already the decision." };
  const { error } = await supabase.rpc("decide_application", { p_id: id, p_status: intent });
  if (error) return dbError(error);
  const d = decisions[intent];
  const sent = await sendEmail(app.email, d.subject, `Hello ${app.full_name},\n\n${d.body}\n\nNamaNex`);
  refresh();
  return { ok: `${d.done} ${sent ? "We emailed the applicant." : "No email was sent, so please tell the applicant yourself."}` };
}

export async function addNote(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const application_id = text(form, "id", 40), body = text(form, "body", 2000);
  if (!isUuid(application_id)) return badId;
  if (!body) return { error: "Write a note first." };
  const { error } = await (await createClient()).from("application_notes").insert({ application_id, body });
  if (error) return dbError(error);
  refresh();
  return { ok: "Note added." };
}

export async function reviewPayment(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id", 40), status = text(form, "intent", 20), note = text(form, "note", 500);
  if (!isUuid(id)) return badId;
  if (status === "rejected" && !note) return { error: "Add a note so the participant knows what to fix." };
  const { error } = await (await createClient()).rpc("review_payment", { p_id: id, p_status: status, p_note: note });
  if (error) return dbError(error);
  refresh();
  return { ok: status === "confirmed" ? "Payment confirmed." : "Receipt rejected." };
}

export async function setWaiver(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id", 40), granted = form.get("intent") === "grant";
  if (!isUuid(id)) return badId;
  const { error } = await (await createClient()).rpc("set_waiver", { p_application: id, p_granted: granted, p_reason: text(form, "reason", 500) });
  if (error) return dbError(error);
  refresh();
  return { ok: granted ? "Waiver granted." : "Waiver removed." };
}

export async function saveCohort(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id", 40);
  const date = (name: string) => (/^\d{4}-\d{2}-\d{2}$/.test(text(form, name, 10)) ? text(form, name, 10) : null);
  const row = {
    name: text(form, "name", 120), status: text(form, "status", 20), schedule: text(form, "schedule", 300),
    starts_on: date("starts_on"), apply_by: date("apply_by"), capacity: Number(form.get("capacity")), fee_etb: Number(form.get("fee_etb")),
  };
  if (!row.name) return { error: "Give the cohort a name." };
  if (!Object.hasOwn(cohortStatus, row.status)) return badId;
  if (!Number.isInteger(row.capacity) || row.capacity < 1 || row.capacity > 1000) return { error: "Places must be between 1 and 1000." };
  if (form.get("fee_etb") === "" || !Number.isInteger(row.fee_etb) || row.fee_etb < 0) return { error: "Enter the fee as a whole number." };
  const table = (await createClient()).from("cohorts");
  const { error } = id ? await table.update(row).eq("id", id).select("id").single() : await table.insert(row);
  if (error?.code === "23505") return { error: "Another cohort is already open. Close it first." };
  if (error) return dbError(error);
  updateTag(PUBLIC_TAG);
  refresh();
  return { ok: "Cohort saved." };
}

export async function savePaymentDetails(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const cohort_id = text(form, "cohort_id", 40);
  if (!isUuid(cohort_id)) return badId;
  const row: Record<string, string> = {
    cohort_id, bank_name: text(form, "bank_name", 120), account_name: text(form, "account_name", 120),
    account_number: text(form, "account_number", 60), instructions: text(form, "instructions", 1000),
  };
  const file = form.get("qr");
  if (checked(form, "remove_qr")) row.qr_image = "";
  else if (file instanceof File && file.size > 0) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return { error: "The QR code must be a PNG, JPG or WebP image." };
    if (file.size > 250 * 1024) return { error: "The QR image must be smaller than 250 KB." };
    row.qr_image = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
  }
  const { error } = await (await createClient()).from("payment_details").upsert(row, { onConflict: "cohort_id" });
  if (error) return dbError(error);
  refresh();
  return { ok: "Payment details saved. Only accepted participants can see them." };
}

export async function saveContent(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const type = text(form, "type", 40), id = text(form, "id", 40);
  if (!Object.hasOwn(contentTypes, type)) return badId;
  const config = contentTypes[type];
  const table = (await createClient()).from(type);
  if (form.get("intent") === "delete") {
    if (!isUuid(id)) return badId;
    const { error } = await table.delete().eq("id", id);
    if (error) return dbError(error);
    updateTag(PUBLIC_TAG);
    refresh();
    return { ok: "Deleted." };
  }
  const row: Record<string, string | number | boolean> = { sort: Math.trunc(Number(form.get("sort")) || 0), published: checked(form, "published") };
  for (const f of config.fields) {
    row[f.name] = text(form, f.name, f.max);
    if (f.required && !row[f.name]) return { error: `Fill in “${f.label}”.` };
  }
  if (config.consent) {
    row.consent_confirmed = checked(form, "consent_confirmed");
    if (row.published && !row.consent_confirmed) return { error: "Confirm the graduate’s permission before publishing." };
  }
  const { error } = id ? await table.update(row).eq("id", id) : await table.insert(row);
  if (error) return dbError(error);
  updateTag(PUBLIC_TAG);
  refresh();
  return { ok: row.published ? "Saved and published." : "Saved. It is not public yet." };
}

export async function setEnquiry(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id", 40), status = form.get("intent") === "handled" ? "handled" : "new";
  if (!isUuid(id)) return badId;
  const { error } = await (await createClient()).from("enquiries").update({ status }).eq("id", id);
  if (error) return dbError(error);
  refresh();
  return { ok: "Updated." };
}

export async function setRole(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(form, "id", 40);
  if (!isUuid(id)) return badId;
  const { error } = await (await createClient()).rpc("set_role", { p_user: id, p_role: text(form, "role", 20) });
  if (error) return dbError(error);
  refresh();
  return { ok: "Role updated." };
}
