import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Answers } from "@/components/answers";
import { Badge, Field, PageIntro } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/form";
import { applicationStatus, birr, day, paymentStatus } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationOverview, Payment } from "@/lib/types";
import { addNote, decideApplication, reviewPayment, setWaiver } from "../../actions";

export default async function ApplicationDetail({ params }: PageProps<"/admin/applications/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [one, notes, payments] = await Promise.all([
    supabase.from("application_overview").select("*").eq("id", id).single(),
    supabase.from("application_notes").select("*").eq("application_id", id).order("created_at", { ascending: false }),
    supabase.from("payments").select("*").eq("application_id", id).order("submitted_at", { ascending: false }),
  ]);
  const app = one.data as ApplicationOverview | null;
  if (!app) notFound();
  if (notes.error || payments.error) throw new Error("Could not load the application");
  const hidden = <input type="hidden" name="id" value={app.id} />;

  return (
    <>
      <PageIntro label={app.cohort_name} title={app.full_name || app.email}>
        <p><Badge status={app.status} labels={applicationStatus} /> {app.submitted_at && `Submitted ${day(app.submitted_at)}`}</p>
        <p>{[app.email, app.phone, app.city].filter(Boolean).join(" · ")}</p>
      </PageIntro>
      <div className="two-col">
        <section><h2>Answers</h2><Answers app={app} /></section>
        <div className="stack">
          <section className="card">
            <h2>Decision</h2>
            <ActionForm action={decideApplication} buttons={[
              { label: "Accept", value: "accepted" }, { label: "Waitlist", value: "waitlisted", tone: "plain" }, { label: "Decline", value: "declined", tone: "danger" },
            ]}>{hidden}</ActionForm>
          </section>
          <section className="card">
            <h2>Fee</h2>
            <p>{app.fee_waived ? "Waived." : `${birr(app.paid_etb)} confirmed of ${birr(app.fee_etb)}.`}</p>
            {(payments.data as Payment[]).map((p) => (
              <div className="block" key={p.id}>
                <p><strong>{birr(p.amount_etb)}</strong> <Badge status={p.status} labels={paymentStatus} /> · <a className="inline-link" href={`/receipts/${p.id}`} target="_blank">Open receipt</a></p>
                {p.review_note && <p>{p.review_note}</p>}
                {p.status === "submitted" && (
                  <ActionForm action={reviewPayment} buttons={[{ label: "Confirm payment", value: "confirmed" }, { label: "Reject", value: "rejected", tone: "danger" }]}>
                    <input type="hidden" name="id" value={p.id} />
                    <Field label="Note to participant" hint="Needed if you reject"><input name="note" maxLength={500} /></Field>
                  </ActionForm>
                )}
              </div>
            ))}
            <div className="block">
              <ActionForm action={setWaiver} buttons={[app.fee_waived ? { label: "Remove waiver", value: "remove", tone: "danger" } : { label: "Grant waiver", value: "grant", tone: "plain" }]}>
                {hidden}
                {!app.fee_waived && <Field label="Reason for a waiver" hint="The participant can see this"><input name="reason" maxLength={500} /></Field>}
              </ActionForm>
            </div>
          </section>
          <section className="card">
            <h2>Private notes</h2>
            <ActionForm action={addNote} buttons={[{ label: "Add note", tone: "plain" }]} resetOnSuccess>
              {hidden}<Field label="Note" hint="Only admins can see this"><textarea name="body" rows={3} maxLength={2000} /></Field>
            </ActionForm>
            {notes.data.map((n) => <p className="keep-lines" key={n.id}><strong>{day(n.created_at)}</strong><br />{n.body}</p>)}
          </section>
        </div>
      </div>
    </>
  );
}
