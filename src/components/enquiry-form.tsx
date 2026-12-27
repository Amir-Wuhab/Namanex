import Link from "next/link";
import { sendEnquiry } from "@/app/enquiry-actions";
import { ActionForm } from "./action-form";
import { Field, Options } from "./ui";

export function EnquiryForm({ kinds }: { kinds: Record<string, string> }) {
  return (
    <ActionForm action={sendEnquiry} buttons={[{ label: "Send message" }]} resetOnSuccess>
      <Field label="What is this about?"><select name="kind" required><Options from={kinds} /></select></Field>
      <Field label="Your name"><input name="name" required maxLength={120} autoComplete="name" /></Field>
      <Field label="Email"><input name="email" type="email" required maxLength={200} autoComplete="email" /></Field>
      <Field label="Organisation" hint="Optional"><input name="organisation" maxLength={200} autoComplete="organization" /></Field>
      <Field label="Message"><textarea name="message" required maxLength={3000} rows={6} /></Field>
      <div className="trap" aria-hidden="true"><label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <p className="field-hint">We use these details only to reply. See our <Link className="inline-link" href="/privacy">privacy notice</Link>.</p>
    </ActionForm>
  );
}
