import Link from "next/link";
import { PageIntro } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="page">
      <PageIntro label="Not found" title="We could not find that page.">
        <p><Link className="inline-link" href="/">Go to the homepage</Link></p>
      </PageIntro>
    </main>
  );
}
