import { ActionForm } from "@/components/action-form";
import { Badge, Field, PageIntro } from "@/components/ui";
import { requireViewer } from "@/lib/auth";
import { birr, day, paymentStatus } from "@/lib/labels";
import { getMyApplication } from "@/lib/my-application";
import { createClient } from "@/lib/supabase/server";
import type { Payment, PaymentDetails } from "@/lib/types";
import { uploadReceipt } from "../actions";

export default async function Fees() {
  const viewer = await requireViewer();
  const { accepted: app } = await getMyApplication(viewer.id);
  if (!app) return <PageIntro label="Fees" title="Nothing to pay yet."><p>You only pay after you are accepted.</p></PageIntro>;

  const supabase = await createClient();
  const [details, payments] = await Promise.all([
    supabase.from("payment_details").select("*").eq("cohort_id", app.cohort_id),
    supabase.from("payments").select("*").eq("application_id", app.id).order("submitted_at", { ascending: false }),
  ]);
  if (details.error || payments.error) throw new Error("Could not load fees");
  const bank = details.data[0] as PaymentDetails | undefined;
  const list = payments.data as Payment[];
  const left = Math.max(0, app.fee_etb - app.paid_etb);
  const owes = !app.fee_waived && left > 0;

  return (
    <>
      <PageIntro label="Fees" title={app.fee_waived ? "Your fee is waived." : left === 0 ? "Paid in full." : `${birr(left)} left to pay`}>
        {!app.fee_waived && <p>{birr(app.paid_etb)} confirmed of {birr(app.fee_etb)}. This is a contribution to training, not an investment.</p>}
      </PageIntro>
      <div className="two-col">
        <div className="stack">
          {owes && (
            <section className="card">
              <h2>1. Make the transfer</h2>
              {bank?.account_number ? (
                <>
                  <dl className="answers">
                    <div><dt>Bank</dt><dd>{bank.bank_name}</dd></div>
                    <div><dt>Account name</dt><dd>{bank.account_name}</dd></div>
                    <div><dt>Account number</dt><dd>{bank.account_number}</dd></div>
                  </dl>
                  {bank.instructions && <p className="keep-lines">{bank.instructions}</p>}
                  {/* eslint-disable-next-line @next/next/no-img-element -- a private inline image, not a file to optimise */}
                  {bank.qr_image && <img className="qr" src={bank.qr_image} alt="QR code for paying the NamaNex account" />}
                </>
              ) : <p>The bank details are not ready yet. Please do not pay until they appear here.</p>}
            </section>
          )}
          {owes && bank?.account_number && (
            <section className="card">
              <h2>2. Upload the receipt</h2>
              <ActionForm action={uploadReceipt} buttons={[{ label: "Upload receipt" }]} resetOnSuccess>
                <Field label="Amount you paid, in ETB"><input name="amount_etb" type="number" inputMode="numeric" min={1} max={app.fee_etb} step={1} required /></Field>
                <Field label="Receipt" hint="PNG, JPG, WebP or PDF, up to 4 MB. Only you and NamaNex admins can open it."><input name="receipt" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required /></Field>
              </ActionForm>
            </section>
          )}
        </div>
        <section>
          <h2>Your receipts</h2>
          {list.length === 0 ? <p>None yet.</p> : (
            <div className="stack">
              {list.map((p) => (
                <article className="card" key={p.id}>
                  <p><strong>{birr(p.amount_etb)}</strong> <Badge status={p.status} labels={paymentStatus} /></p>
                  <p>{day(p.submitted_at)} · <a className="inline-link" href={`/receipts/${p.id}`} target="_blank">Open receipt</a></p>
                  {p.review_note && <p>{p.review_note}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
