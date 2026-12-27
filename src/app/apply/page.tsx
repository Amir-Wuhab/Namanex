import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageIntro } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { birr, day } from "@/lib/labels";
import { getOpenCohort } from "@/lib/public-data";

export const metadata: Metadata = { title: "Apply", description: "How to apply to the NamaNex pilot." };

const SignUp = () => (
  <p className="page-cta">
    <Link className="btn btn-primary" href="/signup?next=/dashboard/application">Create an account to apply</Link>
    <Link className="btn btn-plain" href="/login?next=/dashboard/application">I already have an account</Link>
  </p>
);
async function StartButton() {
  return (await getViewer())
    ? <p className="page-cta"><Link className="btn btn-primary" href="/dashboard/application">Go to my application</Link></p>
    : <SignUp />;
}

export default async function Apply() {
  const cohort = await getOpenCohort();
  return (
    <main className="page">
      <PageIntro label="Apply" title={cohort ? "Applications are open." : "Applications are closed for now."}>
        {cohort
          ? <p>{cohort.name} has up to {cohort.capacity} places. You do not need a business idea to apply.</p>
          : <p>The next cohort has not opened yet. <Link className="inline-link" href="/contact">Contact us</Link> if you have a question.</p>}
      </PageIntro>
      {cohort && (
        <dl className="facts">
          <div><dt>Apply by</dt><dd>{cohort.apply_by ? day(cohort.apply_by) : "Open until places are filled"}</dd></div>
          <div><dt>Starts</dt><dd>{cohort.starts_on ? day(cohort.starts_on) : "To be announced"}</dd></div>
          <div><dt>Schedule</dt><dd>{cohort.schedule}</dd></div>
          <div><dt>Contribution</dt><dd>{birr(cohort.fee_etb)}, only if accepted</dd></div>
        </dl>
      )}
      <section className="block prose">
        <h2>How it works</h2>
        <ol>
          <li>Create an account and confirm your email.</li>
          <li>Answer a short application. You can save it and come back.</li>
          <li>Our team reviews it, and you see the result in your account.</li>
          <li>If accepted, pay by bank transfer and upload the receipt, or use your approved waiver.</li>
        </ol>
        <h2>Who can apply</h2>
        <p>University students, high-school graduates and community members with a business or an idea. The first pilot recruits in Ethiopia.</p>
        <p className="notice">Training does not guarantee funding, investment or a job.</p>
      </section>
      {cohort && <Suspense fallback={<SignUp />}><StartButton /></Suspense>}
    </main>
  );
}
