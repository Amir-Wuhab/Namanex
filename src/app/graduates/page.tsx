import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { getStories } from "@/lib/public-data";

export const metadata: Metadata = { title: "Graduates", description: "People who completed NamaNex and what they built." };

export default async function Graduates() {
  const stories = await getStories();
  return (
    <main className="page">
      <PageIntro label="Graduates" title="The people behind the ideas.">
        <p>We share a graduate’s story only with their permission.</p>
      </PageIntro>
      {stories.length === 0 ? (
        <section className="block empty">
          <h2>The first stories are still being written.</h2>
          <p>Our pilot cohort comes first. You could be part of it.</p>
          <p><Link className="btn btn-primary" href="/apply">How to apply</Link></p>
        </section>
      ) : (
        <div className="cards block">
          {stories.map((s) => (
            <article className="card" key={s.id}><h2>{s.name}</h2><p className="card-tag">{s.headline}</p><p className="keep-lines">{s.body}</p></article>
          ))}
        </div>
      )}
    </main>
  );
}
