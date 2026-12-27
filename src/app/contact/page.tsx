import type { Metadata } from "next";
import { EnquiryForm } from "@/components/enquiry-form";
import { PageIntro } from "@/components/ui";
import { enquiryKind } from "@/lib/labels";

export const metadata: Metadata = { title: "Contact", description: "Ask NamaNex a question." };

export default function Contact() {
  return (
    <main className="page">
      <PageIntro label="Contact" title="Ask us anything."><p>We reply by email.</p></PageIntro>
      <section className="block narrow"><EnquiryForm kinds={{ contact: enquiryKind.contact }} /></section>
    </main>
  );
}
