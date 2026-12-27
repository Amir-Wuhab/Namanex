import { ActionForm } from "@/components/action-form";
import { Badge, Field, Options, PageIntro } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { cohortStatus } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Cohort, PaymentDetails } from "@/lib/types";
import { saveCohort, savePaymentDetails } from "../actions";

function CohortForm({ c }: { c?: Cohort }) {
  return (
    <ActionForm action={saveCohort} buttons={[{ label: c ? "Save cohort" : "Create cohort" }]} resetOnSuccess={!c}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label="Name"><input name="name" required maxLength={120} defaultValue={c?.name} /></Field>
      <Field label="Status"><select name="status" defaultValue={c?.status ?? "draft"}><Options from={cohortStatus} /></select></Field>
      <Field label="Schedule"><input name="schedule" maxLength={300} defaultValue={c?.schedule} /></Field>
      <div className="field-row">
        <Field label="Starts on"><input name="starts_on" type="date" defaultValue={c?.starts_on ?? ""} /></Field>
        <Field label="Apply by"><input name="apply_by" type="date" defaultValue={c?.apply_by ?? ""} /></Field>
        <Field label="Places"><input name="capacity" type="number" min={1} max={1000} required defaultValue={c?.capacity ?? 30} /></Field>
        <Field label="Fee in ETB"><input name="fee_etb" type="number" min={0} required defaultValue={c?.fee_etb ?? 3000} /></Field>
      </div>
      <p className="field-hint">Leave “Apply by” empty to stay open until you close it.</p>
    </ActionForm>
  );
}

function BankForm({ cohortId, d }: { cohortId: string; d?: PaymentDetails }) {
  return (
    <ActionForm action={savePaymentDetails} buttons={[{ label: "Save payment details" }]}>
      <input type="hidden" name="cohort_id" value={cohortId} />
      <Field label="Bank"><input name="bank_name" maxLength={120} defaultValue={d?.bank_name} /></Field>
      <Field label="Account name"><input name="account_name" maxLength={120} defaultValue={d?.account_name} /></Field>
      <Field label="Account number"><input name="account_number" maxLength={60} defaultValue={d?.account_number} autoComplete="off" /></Field>
      <Field label="Instructions" hint="For example, what to write in the transfer note"><textarea name="instructions" rows={3} maxLength={1000} defaultValue={d?.instructions} /></Field>
      <Field label="Payment QR code" hint={d?.qr_image ? "One is saved. Choose a file to replace it." : "Optional. PNG, JPG or WebP under 250 KB"}><input name="qr" type="file" accept="image/png,image/jpeg,image/webp" /></Field>
      {d?.qr_image && <label className="check"><input type="checkbox" name="remove_qr" /><span>Remove the saved QR code</span></label>}
    </ActionForm>
  );
}

export default async function Cohorts() {
  await requireAdmin();
  const supabase = await createClient();
  const [cohorts, details] = await Promise.all([
    supabase.from("cohorts").select("*").order("created_at", { ascending: false }), supabase.from("payment_details").select("*"),
  ]);
  if (cohorts.error || details.error) throw new Error("Could not load cohorts");
  return (
    <>
      <PageIntro label="Admin" title="Cohorts"><p>Only one cohort can be open for applications at a time.</p></PageIntro>
      <div className="stack">
        {(cohorts.data as Cohort[]).map((c, i) => (
          <details className="fold" key={c.id} open={i === 0}>
            <summary>{c.name} <Badge status={c.status} labels={cohortStatus} /></summary>
            <div className="two-col">
              <section><h2>Details</h2><CohortForm c={c} /></section>
              <section><h2>How to pay</h2><BankForm cohortId={c.id} d={(details.data as PaymentDetails[]).find((d) => d.cohort_id === c.id)} /></section>
            </div>
          </details>
        ))}
        <details className="fold"><summary>Create a cohort</summary><div className="narrow"><CohortForm /></div></details>
      </div>
    </>
  );
}
