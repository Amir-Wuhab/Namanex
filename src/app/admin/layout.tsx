import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/auth-actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

// Each admin page checks the role itself. This layout only draws the menu.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <nav className="sub-nav" aria-label="Admin">
        <Link href="/admin">Overview</Link>
        <Link href="/admin/applications">Applications</Link>
        <Link href="/admin/cohorts">Cohorts</Link>
        <Link href="/admin/content">Content</Link>
        <Link href="/admin/enquiries">Enquiries</Link>
        <Link href="/admin/people">People</Link>
        <form action={signOut}><button type="submit">Sign out</button></form>
      </nav>
      <main className="page dash">{children}</main>
    </>
  );
}
