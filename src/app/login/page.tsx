import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signIn } from "@/app/auth-actions";
import { ActionForm } from "@/components/action-form";
import { Field, Loading, PageIntro } from "@/components/ui";
import { safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };
type Search = PageProps<"/login">["searchParams"];

async function LinkFailed({ search }: { search: Search }) {
  return (await search).link === "failed"
    ? <p className="notice" role="alert">That email link has expired or was already used. Sign in, or ask for a new link.</p> : null;
}
// The whole form waits for the address, because a field that streams in later is not attached to its form.
async function SignInForm({ search }: { search: Search }) {
  const next = safeNext((await search).next);
  return (
    <ActionForm action={signIn} buttons={[{ label: "Sign in" }]}>
      <input type="hidden" name="next" value={next} />
      <Field label="Email"><input name="email" type="email" required autoComplete="email" /></Field>
      <Field label="Password"><input name="password" type="password" required autoComplete="current-password" /></Field>
    </ActionForm>
  );
}

export default function Login({ searchParams }: PageProps<"/login">) {
  return (
    <main className="page">
      <PageIntro label="Your account" title="Sign in" />
      <div className="narrow stack">
        <Suspense><LinkFailed search={searchParams} /></Suspense>
        <Suspense fallback={<Loading />}><SignInForm search={searchParams} /></Suspense>
        <p><Link className="inline-link" href="/forgot-password">Forgot your password?</Link></p>
        <p>New here? <Link className="inline-link" href="/signup">Create an account</Link></p>
      </div>
    </main>
  );
}
