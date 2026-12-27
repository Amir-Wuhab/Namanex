import "server-only";
import { createClient } from "./supabase/server";
import type { ApplicationOverview, OpenCohort } from "./types";

/** The person's application for the open cohort, or their latest one if they have not started a new one. */
export async function getMyApplication(userId: string) {
  const supabase = await createClient();
  const [apps, open] = await Promise.all([
    supabase.from("application_overview").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("open_cohort").select("*"),
  ]);
  if (apps.error || open.error) throw new Error("Could not load the application");
  const all = apps.data as ApplicationOverview[];
  const cohort = (open.data[0] as OpenCohort | undefined) ?? null;
  const current = all.find((a) => a.cohort_id === cohort?.id) ?? null;
  const accepted = all.find((a) => a.status === "accepted") ?? null;
  return { cohort, current, accepted, latest: accepted ?? current ?? all[0] ?? null };
}
