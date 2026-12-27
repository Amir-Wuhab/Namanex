import type { Metadata } from "next";
import { requestReset } from "@/app/auth-actions";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPassword() {
  return (
    <main className="page">
      <PageIntro label="Your account" title="Reset your password"><p>We will email you a link to choose a new one.</p></PageIntro>
      <div className="narrow">
        <ActionForm action={requestReset} buttons={[{ label: "Send reset link" }]}>
          <Field label="Email"><input name="email" type="email" required autoComplete="email" /></Field>
        </ActionForm>
      </div>
    </main>
  );
}
