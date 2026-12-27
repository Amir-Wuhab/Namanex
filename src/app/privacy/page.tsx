import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main className="page">
      <PageIntro label="Privacy" title="How we use your information."><p>Last updated 24 December 2026.</p></PageIntro>
      <section className="block prose">
        <h2>What we collect</h2>
        <ul>
          <li>Account: your name, email, and phone and city if you add them.</li>
          <li>Application: your answers, including any fee-waiver request.</li>
          <li>Fees: the amount and the bank-transfer receipt you upload.</li>
          <li>Messages: what you send through our contact and partner forms.</li>
        </ul>
        <h2>Why we use it</h2>
        <p>We use it to review applications, run the programme, confirm fees and reply to you. We do not sell it.</p>
        <h2>Who can see it</h2>
        <p>You and NamaNex admins can see your application and receipts. Service providers that host our website, database and email process this data for us.</p>
        <h2>Graduate stories</h2>
        <p>We publish a graduate’s name or story only with their permission. They can ask us to remove it at any time.</p>
        <h2>Cookies</h2>
        <p>We use only the cookies needed to keep you signed in.</p>
        <h2>Your choices</h2>
        <p>Ask us to see, correct or delete your information through the <Link className="inline-link" href="/contact">contact page</Link>.</p>
      </section>
    </main>
  );
}
