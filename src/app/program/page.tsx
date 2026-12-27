import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { modules } from "@/content/curriculum";
import { birr } from "@/lib/labels";
import { getOpenCohort } from "@/lib/public-data";

export const metadata: Metadata = { title: "Programme", description: "48 lecture hours over 3 months, live online: self, problems, market." };

export default async function Program() {
  const cohort = await getOpenCohort();
  return (
    <main className="page">
      <PageIntro label="The programme" title="From knowing yourself to serving a market.">
        <p>NamaNex is a live online programme for people who want to find real problems and turn them into feasible ventures.</p>
      </PageIntro>
      <dl className="facts">
        <div><dt>Length</dt><dd>3 months</dd></div>
        <div><dt>Rhythm</dt><dd>2 days a week, 2 hours a day</dd></div>
        <div><dt>Teaching</dt><dd>48 lecture hours</dd></div>
        <div><dt>Contribution</dt><dd>{birr(cohort?.fee_etb ?? 3000)} in total</dd></div>
      </dl>
      <section className="block">
        <h2>Three modules, in this order</h2>
        <div className="cards">
          {modules.map((m) => (
            <article className="card" key={m.key}>
              <p className="card-tag">{m.key} · {m.hours} hours</p>
              <h3>{m.name}</h3>
              <p>{m.summary}</p>
            </article>
          ))}
        </div>
        <p><Link className="inline-link" href="/program/curriculum">See all 48 lectures</Link></p>
      </section>
      <section className="block prose">
        <h2>Between lectures</h2>
        <p>Lectures give you the idea. You then practise it: observing your community, interviewing people, keeping a Problem Bank and testing what you believe. This work is extra to the 48 lecture hours.</p>
        <h2>Fees and waivers</h2>
        <p>You pay only after you are accepted, by bank transfer. If the contribution is a barrier, ask for a waiver in your application. Waivers depend on available funding.</p>
        <h2>What completing the programme gives you</h2>
        <p>You earn a certificate of completion. The strongest ventures can then go through a separate validation step. Training does not guarantee funding, investment or a job.</p>
      </section>
      <p className="page-cta"><Link className="btn btn-primary" href="/apply">How to apply</Link></p>
    </main>
  );
}
