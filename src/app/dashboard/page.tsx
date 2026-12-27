import Link from "next/link";
import { Badge, PageIntro } from "@/components/ui";
import { requireViewer } from "@/lib/auth";
import { applicationStatus, birr } from "@/lib/labels";
import { getMyApplication } from "@/lib/my-application";
import type { ApplicationOverview } from "@/lib/types";

const next: Record<string, string> = {
  draft: "Finish your answers and submit when you are ready.",
  submitted: "Our team is reading your application. You will see the result here.",
  accepted: "You have a place in the cohort.",
  waitlisted: "All places are taken for now. We will contact you if one opens.",
  declined: "We could not offer you a place this time. You are welcome to apply to a later cohort.",
};

function Fees({ app }: { app: ApplicationOverview }) {
  const left = app.fee_etb - app.paid_etb;
  return (
    <article className="card">
      <h2>Fees</h2>
      <p>{app.fee_waived ? "Your fee is waived." : left <= 0 ? "Paid in full. Thank you." : `${birr(left)} left to pay.`}</p>
      {!app.fee_waived && left > 0 && <p><Link className="btn btn-primary" href="/dashboard/fees">Pay and upload receipt</Link></p>}
    </article>
  );
}

export default async function Dashboard() {
  const viewer = await requireViewer();
  const { cohort, latest } = await getMyApplication(viewer.id);
  return (
    <>
      <PageIntro label="Overview" title={`Welcome${viewer.full_name ? `, ${viewer.full_name.split(" ")[0]}` : ""}`} />
      <div className="cards">
        <article className="card">
          <h2>Application</h2>
          {latest ? (
            <>
              <p><Badge status={latest.status} labels={applicationStatus} /></p>
              <p>{latest.cohort_name}. {next[latest.status]}</p>
              <p><Link className={`btn btn-${latest.status === "draft" ? "primary" : "plain"}`} href="/dashboard/application">{latest.status === "draft" ? "Continue" : "View"}</Link></p>
            </>
          ) : cohort ? (
            <><p>{cohort.name} is open.</p><p><Link className="btn btn-primary" href="/dashboard/application">Start application</Link></p></>
          ) : <p>Applications are closed for now.</p>}
        </article>
        {latest?.status === "accepted" && <Fees app={latest} />}
        {latest?.status === "accepted" && (
          <article className="card"><h2>Learning space</h2><p>Your lectures will appear here before the cohort starts.</p></article>
        )}
      </div>
    </>
  );
}
