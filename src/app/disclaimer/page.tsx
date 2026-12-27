import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Disclaimer" };

export default function Disclaimer() {
  return (
    <main className="page">
      <PageIntro label="Disclaimer" title="What NamaNex does not promise." />
      <section className="block prose">
        <h2>No funding guarantee</h2>
        <p>Completing the programme makes a venture eligible for assessment. It does not create a right to funding, investment, employment or income.</p>
        <h2>No investment offer</h2>
        <p>Nothing on this website offers or invites investment. Investor forms record interest only.</p>
        <h2>No university credit</h2>
        <p>The programme is 48 lecture hours. It does not currently carry university credit.</p>
        <h2>Not professional advice</h2>
        <p>Our training is educational. It is not legal, tax, financial or investment advice.</p>
      </section>
    </main>
  );
}
