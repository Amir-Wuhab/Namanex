import type { Metadata } from "next";
import { EnquiryForm } from "@/components/enquiry-form";
import { PageIntro } from "@/components/ui";
import { enquiryKind } from "@/lib/labels";

export const metadata: Metadata = { title: "Partners", description: "Mentor, teach, host a cohort or register investor interest." };
const { mentor, lecturer, institution, investor } = enquiryKind;

export default function Partners() {
  return (
    <main className="page">
      <PageIntro label="Partners" title="Help someone take the next step.">
        <p>NamaNex grows through people who share time, knowledge and networks.</p>
      </PageIntro>
      <section className="block">
        <div className="cards">
          <article className="card"><h2>Mentors</h2><p>Guide participants as they test ideas in the real world.</p></article>
          <article className="card"><h2>Guest lecturers</h2><p>Join a live online session and share practical experience.</p></article>
          <article className="card"><h2>Institutions</h2><p>Help us reach students, graduates and communities.</p></article>
          <article className="card"><h2>Investors</h2><p>Register interest only. We do not offer investments, and no venture information is available on this site.</p></article>
        </div>
      </section>
      <section className="block narrow"><h2>Tell us how you would like to help</h2><EnquiryForm kinds={{ mentor, lecturer, institution, investor }} /></section>
    </main>
  );
}
