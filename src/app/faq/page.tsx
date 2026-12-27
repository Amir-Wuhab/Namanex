import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { getFaqs } from "@/lib/public-data";

export const metadata: Metadata = { title: "FAQ", description: "Eligibility, fees, internet needs and funding." };

export default async function Faq() {
  const faqs = await getFaqs();
  return (
    <main className="page">
      <PageIntro label="FAQ" title="Questions people ask first." />
      <section className="block faq-list">
        {faqs.map((f) => (
          <details key={f.id}><summary>{f.question}</summary><p className="keep-lines">{f.answer}</p></details>
        ))}
        <p>{faqs.length > 0 ? "Something else?" : "Have a question?"} <Link className="inline-link" href="/contact">Ask us</Link>.</p>
      </section>
    </main>
  );
}
