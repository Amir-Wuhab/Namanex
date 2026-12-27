import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "./supabase/server";
import { isConfigured } from "./supabase/env";
import type { Profile } from "./types";

/** The signed-in person, or null. Checked with the auth server, never read from the cookie alone. */
export const getViewer = cache(async (): Promise<Profile | null> => {
  await connection(); // Always per request: an account page must never be prerendered.
  if (!isConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
  return profile as Profile | null;
});

export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

export async function requireAdmin() {
  const viewer = await requireViewer();
  if (viewer.role !== "admin") redirect("/dashboard");
  return viewer;
}

/** Only allow redirects to pages on this site. */
export const safeNext = (value: unknown, fallback = "/dashboard") =>
  typeof value === "string" && /^\/(?![/\\])[\w\-/]*$/.test(value) ? value : fallback;
