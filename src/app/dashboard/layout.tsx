import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/auth-actions";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

async function AdminLink() {
  return (await getViewer())?.role === "admin" ? <Link href="/admin">Admin area</Link> : null;
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <>
      <nav className="sub-nav" aria-label="My account">
        <Link href="/dashboard">Overview</Link>
        <Link href="/dashboard/application">Application</Link>
        <Link href="/dashboard/fees">Fees</Link>
        <Link href="/dashboard/profile">Profile</Link>
        <Suspense><AdminLink /></Suspense>
        <form action={signOut}><button type="submit">Sign out</button></form>
      </nav>
      <main className="page dash">{children}</main>
    </>
  );
}
