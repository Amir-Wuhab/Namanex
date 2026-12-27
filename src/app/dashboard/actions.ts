"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireViewer } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { checked, dbError, text } from "@/lib/form";
import { groupType, internetAccess } from "@/lib/labels";
import { getMyApplication } from "@/lib/my-application";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

export async function saveApplication(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const { cohort, current } = await getMyApplication(viewer.id);
  if (!cohort) return { error: "Applications are closed." };
  if (current && current.status !== "draft") return { error: "You have already submitted this application." };

  const group = text(form, "group_type", 20), internet = text(form, "internet_access", 20);
  const answers = {
    group_type: Object.hasOwn(groupType, group) ? group : "",
    internet_access: Object.hasOwn(internetAccess, internet) ? internet : "",
    background: text(form, "background"), motivation: text(form, "motivation"),
    availability: text(form, "availability", 1000), idea: text(form, "idea"),
    waiver_requested: checked(form, "waiver_requested"), waiver_reason: text(form, "waiver_reason", 1000),
    consent: checked(form, "consent"),
  };
  const supabase = await createClient();
  // Save first, so nothing typed is lost if submitting is refused.
  const saved = current
    ? await supabase.from("applications").update(answers).eq("id", current.id).select("id").single()
    : await supabase.from("applications").insert({ user_id: viewer.id, cohort_id: cohort.id, status: "draft", ...answers }).select("id").single();
  if (saved.error) return dbError(saved.error);
  if (form.get("intent") !== "submit") {
    revalidatePath("/dashboard", "layout");
    return { ok: "Saved. You can come back to this later." };
  }

  const missing = [
    !answers.group_type && "which group you belong to", !answers.background && "your background", !answers.motivation && "your motivation",
    !answers.availability && "your availability", !answers.internet_access && "your internet access",
    answers.waiver_requested && !answers.waiver_reason && "the reason for your waiver request", !answers.consent && "your agreement",
  ].filter(Boolean);
  if (missing.length) return { error: `Saved as a draft. To submit, add ${missing.join(", ")}.` };

  const { error } = await supabase.from("applications").update({ status: "submitted" }).eq("id", saved.data.id).select("id").single();
  if (error) return dbError(error);
  await sendEmail(viewer.email, "We received your NamaNex application",
    `Hello ${viewer.full_name},\n\nWe have received your application to ${cohort.name}. You can follow its status in your NamaNex account.\n\nNamaNex`);
  revalidatePath("/dashboard", "layout");
  return { ok: "Submitted. Thank you for applying." };
}

/** Works out the file type from its first bytes, because names and browser labels can be wrong. */
function fileType(b: Uint8Array) {
  const starts = (...sig: number[]) => sig.every((v, i) => b[i] === v);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return { ext: "png", mime: "image/png" };
  if (starts(0xff, 0xd8, 0xff)) return { ext: "jpg", mime: "image/jpeg" };
  if (starts(0x25, 0x50, 0x44, 0x46)) return { ext: "pdf", mime: "application/pdf" };
  if (starts(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { ext: "webp", mime: "image/webp" };
  return null;
}

export async function uploadReceipt(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const { accepted } = await getMyApplication(viewer.id);
  if (!accepted) return { error: "You can upload a receipt after you are accepted." };
  const amount = Number(form.get("amount_etb"));
  if (!Number.isInteger(amount) || amount < 1 || amount > accepted.fee_etb) return { error: `Enter a whole amount up to ${accepted.fee_etb} ETB.` };
  const file = form.get("receipt");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose your receipt file." };
  if (file.size > 4 * 1024 * 1024) return { error: "The file is larger than 4 MB. Choose a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = fileType(bytes);
  if (!type) return { error: "Upload a PNG, JPG, WebP or PDF file." };

  const supabase = await createClient();
  const path = `${viewer.id}/${randomUUID()}.${type.ext}`;
  const upload = await supabase.storage.from("receipts").upload(path, bytes, { contentType: type.mime });
  if (upload.error) {
    console.error("Receipt upload failed", upload.error.message);
    return { error: "The upload did not go through. Please try again." };
  }
  const { error } = await supabase.from("payments").insert({ application_id: accepted.id, amount_etb: amount, receipt_path: path });
  if (error) return dbError(error);
  await sendEmail(process.env.STAFF_EMAIL ?? "", "A NamaNex fee receipt needs checking", `${viewer.full_name} uploaded a receipt for ${amount} ETB.`);
  revalidatePath("/dashboard", "layout");
  return { ok: "Receipt uploaded. We will check it and update your balance." };
}

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const full_name = text(form, "full_name", 120);
  if (!full_name) return { error: "Enter your full name." };
  const { error } = await (await createClient()).from("profiles")
    .update({ full_name, phone: text(form, "phone", 40), city: text(form, "city", 120) }).eq("id", viewer.id);
  if (error) return dbError(error);
  revalidatePath("/dashboard", "layout");
  return { ok: "Profile saved." };
}
