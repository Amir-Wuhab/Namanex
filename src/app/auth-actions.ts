"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth";
import { checked, isEmail, text } from "@/lib/form";
import { isConfigured, siteUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

const notReady = { error: "Accounts are not switched on yet. Please try again later." };
const tooMany = { error: "Too many attempts. Wait a few minutes and try again." };
const confirmUrl = (next: string) => `${siteUrl}/auth/confirm?next=${encodeURIComponent(next)}`;

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!isConfigured) return notReady;
  const email = text(form, "email", 200).toLowerCase();
  const name = text(form, "full_name", 120);
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "Enter your full name." };
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Use a password with at least 8 characters." };
  if (!checked(form, "terms")) return { error: "Agree to the terms and privacy notice to continue." };

  const { error } = await (await createClient()).auth.signUp({
    email, password,
    options: { data: { full_name: name }, emailRedirectTo: confirmUrl(safeNext(form.get("next"))) },
  });
  if (error?.status === 429) return tooMany;
  if (error?.code === "weak_password") return { error: "Choose a stronger password." };
  if (error && error.code !== "user_already_exists") {
    console.error("Sign-up failed", error.code);
    return { error: "We could not create the account. Please try again." };
  }
  // The same answer whether or not the address is already registered.
  return { ok: "Check your email and open the link to confirm your account. If you already have one, sign in instead." };
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!isConfigured) return notReady;
  const { error } = await (await createClient()).auth.signInWithPassword({
    email: text(form, "email", 200).toLowerCase(), password: String(form.get("password") ?? ""),
  });
  if (error?.status === 429) return tooMany;
  if (error?.code === "email_not_confirmed") return { error: "Confirm your email first. Open the link we sent you." };
  if (error) return { error: "That email and password do not match." };
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  if (!isConfigured) return notReady;
  const email = text(form, "email", 200).toLowerCase();
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  const { error } = await (await createClient()).auth.resetPasswordForEmail(email, { redirectTo: confirmUrl("/reset-password") });
  if (error?.status === 429) return tooMany;
  return { ok: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use a password with at least 8 characters." };
  if (password !== form.get("confirm")) return { error: "The two passwords do not match." };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "This reset link has expired. Ask for a new one." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? "Choose a password you have not used here before." : "We could not change the password. Ask for a new link." };
  redirect("/dashboard");
}
