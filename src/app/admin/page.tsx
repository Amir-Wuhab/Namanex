import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationOverview } from "@/lib/types";

export default async function AdminHome() {
  await requireAdmin();
  const supabase = await createClient();
  const [apps, enquiries] = await Promise.all([
    supabase.from("application_overview").select("status,receipts_waiting"),
    supabase.from("enquiries").select("id").eq("status", "new"),
  ]);
  if (apps.error || enquiries.error) throw new Error("Could not load the overview");
  const list = apps.data as Pick<ApplicationOverview, "status" | "receipts_waiting">[];
  const count = (s: string) => list.filter((a) => a.status === s).length;
  const tiles: [string, number, string][] = [
    ["Applications to review", count("submitted"), "/admin/applications?status=submitted"],
    ["Receipts to check", list.reduce((n, a) => n + a.receipts_waiting, 0), "/admin/applications?status=receipts"],
    ["Accepted", count("accepted"), "/admin/applications?status=accepted"],
    ["Waitlisted", count("waitlisted"), "/admin/applications?status=waitlisted"],
    ["New enquiries", enquiries.data.length, "/admin/enquiries"],
  ];
  return (
    <>
      <PageIntro label="Admin" title="What needs attention" />
      <div className="cards">
        {tiles.map(([label, n, href]) => (
          <Link className="card" key={label} href={href}><h2>{n}</h2><p>{label}</p></Link>
        ))}
      </div>
    </>
  );
}
