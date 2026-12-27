import Link from "next/link";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";

async function AccountLink() {
  const viewer = await getViewer();
  return viewer ? <Link className="sign-in-link" href="/dashboard">My account</Link> : <SignIn />;
}
const SignIn = () => <Link className="sign-in-link" href="/login">Sign in</Link>;

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="NamaNex home">
        <span className="brand-mark" aria-hidden="true">∞</span>
        <span className="brand-name">NamaNex</span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <Link href="/program">Programme</Link>
        <Link href="/about">About</Link>
        <Link href="/graduates">Graduates</Link>
        <Link href="/partners">Partners</Link>
      </nav>
      <div className="header-actions">
        <Suspense fallback={<SignIn />}><AccountLink /></Suspense>
        <Link className="button button-small button-dark" href="/apply">Apply <span aria-hidden="true">↗</span></Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link className="brand brand-footer" href="/" aria-label="NamaNex home">
        <span className="brand-mark" aria-hidden="true">∞</span>
        <span className="brand-name">NamaNex</span>
      </Link>
      <p>Awaken. Build. Flourish.</p>
      <nav className="footer-links" aria-label="Footer">
        <Link href="/faq">FAQ</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link><Link href="/disclaimer">Disclaimer</Link>
      </nav>
      <span className="copyright">© NamaNex · 3ZERO Club Training</span>
    </footer>
  );
}
