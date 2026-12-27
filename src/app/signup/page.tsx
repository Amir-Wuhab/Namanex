import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signUp } from "@/app/auth-actions";
import { ActionForm } from "@/components/action-form";
import { Field, Loading, PageIntro } from "@/components/ui";
import { safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account" };

// The whole form waits for the address, because a field that streams in later is not attached to its form.
async function SignUpForm({ search }: { search: PageProps<"/signup">["searchParams"] }) {
  const next = safeNext((await search).next);
  return (
    <ActionForm action={signUp} buttons={[{ label: "Create account" }]}>
      <input type="hidden" name="next" value={next} />
      <Field label="Full name"><input name="full_name" required maxLength={120} autoComplete="name" /></Field>
      <Field label="Email"><input name="email" type="email" required autoComplete="email" /></Field>
      <Field label="Password" hint="At least 8 characters"><input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
      <label className="check"><input name="terms" type="checkbox" required /><span>I agree to the <Link className="inline-link" href="/terms">terms</Link> and <Link className="inline-link" href="/privacy">privacy notice</Link>.</span></label>
    </ActionForm>
  );
}

export default function SignUp({ searchParams }: PageProps<"/signup">) {
  return (
    <main className="page">
      <PageIntro label="Your account" title="Create an account"><p>You need one to apply. We will email you a link to confirm it.</p></PageIntro>
      <div className="narrow stack">
        <Suspense fallback={<Loading />}><SignUpForm search={searchParams} /></Suspense>
        <p>Already registered? <Link className="inline-link" href="/login">Sign in</Link></p>
      </div>
    </main>
  );
}
