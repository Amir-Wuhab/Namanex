import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { isConfigured, supabaseKey, supabaseUrl } from "./supabase/env";
import type { Announcement, Faq, OpenCohort, Story, TeamMember } from "./types";

export const PUBLIC_TAG = "public-content";

async function readPublic<T>(table: string, columns: string, published: boolean): Promise<T[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_TAG);
  if (!isConfigured) return [];
  const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
  let query = supabase.from(table).select(columns);
  if (published) query = query.eq("published", true).order("sort");
  const { data, error } = await query;
  if (error) {
    // A database problem should not take the public pages down.
    console.error(`Could not read ${table}: ${error.message}`);
    return [];
  }
  return data as T[];
}

export const getOpenCohort = async () => (await readPublic<OpenCohort>("open_cohort", "*", false))[0] ?? null;
export const getFaqs = () => readPublic<Faq>("faqs", "id,question,answer", true);
export const getTeam = () => readPublic<TeamMember>("team_members", "id,name,title,bio", true);
export const getStories = () => readPublic<Story>("stories", "id,name,headline,body", true);
export const getAnnouncements = () => readPublic<Announcement>("announcements", "id,title,body", true);
