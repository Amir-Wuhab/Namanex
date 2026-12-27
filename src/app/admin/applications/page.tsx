import Link from "next/link";
import { Badge, PageIntro } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { applicationStatus, birr, day, groupType } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationOverview } from "@/lib/types";

const filters: Record<string, string> = {
  all: "All", submitted: "Under review", accepted: "Accepted", waitlisted: "Waitlisted", declined: "Not accepted", receipts: "Receipts to check",
};
const fee = (a: ApplicationOverview) =>
  a.status !== "accepted" ? (a.waiver_requested ? "Waiver requested" : "–") : a.fee_waived ? "Waived" : `${birr(a.paid_etb)} of ${birr(a.fee_etb)}`;

export default async function Applications({ searchParams }: PageProps<"/admin/applications">) {
  await requireAdmin();
  const asked = String((await searchParams).status ?? "all");
  const filter = Object.hasOwn(filters, asked) ? asked : "all";
  const { data, error } = await (await createClient()).from("application_overview").select("*").order("submitted_at", { ascending: false });
  if (error) throw new Error("Could not load applications");
  const list = (data as ApplicationOverview[]).filter((a) => filter === "all" || (filter === "receipts" ? a.receipts_waiting > 0 : a.status === filter));
  return (
    <>
      <PageIntro label="Admin" title="Applications" />
      <nav className="filters" aria-label="Filter applications">
        {Object.entries(filters).map(([key, label]) => (
          <Link key={key} href={`/admin/applications?status=${key}`} aria-current={key === filter ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      {list.length === 0 ? <p>No applications here.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Applicant</th><th>Group</th><th>Submitted</th><th>Status</th><th>Fee</th></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id}>
                  <td><Link className="inline-link" href={`/admin/applications/${a.id}`}>{a.full_name || a.email}</Link><br />{a.cohort_name}</td>
                  <td>{groupType[a.group_type]}</td>
                  <td>{a.submitted_at && day(a.submitted_at)}</td>
                  <td><Badge status={a.status} labels={applicationStatus} /></td>
                  <td>{fee(a)}{a.receipts_waiting > 0 && <><br />{a.receipts_waiting} to check</>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
