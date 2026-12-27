import { ActionForm } from "@/components/action-form";
import { Answers } from "@/components/answers";
import { Badge, Field, Options, PageIntro } from "@/components/ui";
import { requireViewer } from "@/lib/auth";
import { applicationStatus, birr, day, groupType, internetAccess } from "@/lib/labels";
import { getMyApplication } from "@/lib/my-application";
import { saveApplication } from "../actions";

export default async function ApplicationPage() {
  const viewer = await requireViewer();
  const { cohort, current, latest } = await getMyApplication(viewer.id);

  if (latest && (latest.status === "accepted" || (current && current.status !== "draft") || !cohort)) {
    return (
      <>
        <PageIntro label="Application" title={latest.cohort_name}>
          <p><Badge status={latest.status} labels={applicationStatus} /> {latest.submitted_at ? `Submitted ${day(latest.submitted_at)}` : "This cohort closed before you submitted."}</p>
        </PageIntro>
        <div className="prose"><Answers app={latest} /></div>
      </>
    );
  }
  if (!cohort) return <PageIntro label="Application" title="Applications are closed for now."><p>Check back when the next cohort opens.</p></PageIntro>;

  const a = current;
  return (
    <>
      <PageIntro label="Application" title={`Apply to ${cohort.name}`}><p>Save as often as you like. After you submit, you cannot change your answers.</p></PageIntro>
      <div className="narrow">
        <ActionForm action={saveApplication} buttons={[{ label: "Submit application", value: "submit" }, { label: "Save draft", value: "save", tone: "plain" }]}>
          <Field label="Which describes you best?"><select name="group_type" defaultValue={a?.group_type ?? ""}><option value="">Choose one</option><Options from={groupType} /></select></Field>
          <Field label="Your background" hint="Studies, work, or anything you have built or led"><textarea name="background" rows={5} maxLength={3000} defaultValue={a?.background} /></Field>
          <Field label="Why do you want to join?"><textarea name="motivation" rows={5} maxLength={3000} defaultValue={a?.motivation} /></Field>
          <Field label="Which days and times can you attend?" hint={cohort.schedule}><textarea name="availability" rows={3} maxLength={1000} defaultValue={a?.availability} /></Field>
          <Field label="How is your internet access?" hint="This does not affect the decision. It helps us plan sessions."><select name="internet_access" defaultValue={a?.internet_access ?? ""}><option value="">Choose one</option><Options from={internetAccess} /></select></Field>
          <Field label="A problem or idea you are working on" hint="Optional"><textarea name="idea" rows={4} maxLength={3000} defaultValue={a?.idea} /></Field>
          <label className="check"><input type="checkbox" name="waiver_requested" defaultChecked={a?.waiver_requested} /><span>I would like to ask for a fee waiver. The contribution is {birr(cohort.fee_etb)}.</span></label>
          <Field label="Reason for the waiver" hint="Only if you ticked the box above"><textarea name="waiver_reason" rows={3} maxLength={1000} defaultValue={a?.waiver_reason} /></Field>
          <label className="check"><input type="checkbox" name="consent" defaultChecked={a?.consent} /><span>My answers are true, and NamaNex may use them to review my application. I understand that training does not guarantee funding.</span></label>
        </ActionForm>
      </div>
    </>
  );
}
