import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { siteUrl } from "@/lib/supabase/env";
import "./globals.css";
import "./site.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "NamaNex | 3ZERO Club Training", template: "%s | NamaNex" },
  description:
    "NamaNex inspires and enables young changemakers to build sustainable social business solutions toward a World of Three Zeros.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#content">Skip to content</a>
        <SiteHeader />
        <div id="content">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
