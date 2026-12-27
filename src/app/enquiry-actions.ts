"use server";

import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/env";
import { dbError, isEmail, text } from "@/lib/form";
import { enquiryKind } from "@/lib/labels";
import { sendEmail } from "@/lib/email";
import type { FormState } from "@/lib/types";

export async function sendEnquiry(_: FormState, form: FormData): Promise<FormState> {
  const thanks = { ok: "Thank you. We have received your message." };
  if (text(form, "website")) return thanks; // Hidden field that only bots fill in.
  const row = {
    kind: text(form, "kind", 20), name: text(form, "name", 120), email: text(form, "email", 200),
    organisation: text(form, "organisation", 200), message: text(form, "message"),
  };
  if (!Object.hasOwn(enquiryKind, row.kind)) return { error: "Choose what your message is about." };
  if (!row.name || !row.message) return { error: "Add your name and a message." };
  if (!isEmail(row.email)) return { error: "Enter a valid email address so we can reply." };
  if (!isConfigured) return { error: "Messages are not switched on yet. Please try again later." };

  const { error } = await (await createClient()).from("enquiries").insert(row);
  if (error) return dbError(error);
  await sendEmail(process.env.STAFF_EMAIL ?? "", `New NamaNex enquiry: ${enquiryKind[row.kind]}`,
    `${row.name} (${row.email})\n${row.organisation}\n\n${row.message}`);
  return thanks;
}
