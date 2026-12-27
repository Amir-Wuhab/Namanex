import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <main className="page">
      <PageIntro label="Terms" title="Participant terms."><p>Last updated 24 December 2026.</p></PageIntro>
      <section className="block prose">
        <h2>Applying</h2>
        <p>Give true and complete answers. Applying does not guarantee a place. Our team decides, and places are limited.</p>
        <h2>Contribution</h2>
        <p>The contribution goes toward training and daily operations. It is not an investment and does not buy a right to funding. Contact us about refunds before you pay.</p>
        <h2>Taking part</h2>
        <p>Be honest in your evidence, respect the people you interview, and treat other participants fairly.</p>
        <h2>Learning materials</h2>
        <p>Lecture notes are for accepted participants. Do not publish or resell them.</p>
        <h2>Your account</h2>
        <p>Keep your password private. We may close accounts that are misused.</p>
      </section>
    </main>
  );
}
