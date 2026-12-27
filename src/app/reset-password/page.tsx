import type { Metadata } from "next";
import { updatePassword } from "@/app/auth-actions";
import { ActionForm } from "@/components/action-form";
import { Field, PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPassword() {
  return (
    <main className="page">
      <PageIntro label="Your account" title="Choose a new password" />
      <div className="narrow">
        <ActionForm action={updatePassword} buttons={[{ label: "Save password" }]}>
          <Field label="New password" hint="At least 8 characters"><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
          <Field label="Repeat new password"><input name="confirm" type="password" required minLength={8} autoComplete="new-password" /></Field>
        </ActionForm>
      </div>
    </main>
  );
}
