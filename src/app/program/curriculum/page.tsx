import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";
import { modules } from "@/content/curriculum";

export const metadata: Metadata = { title: "Curriculum", description: "The 48 NamaNex lectures, by module." };

export default function Curriculum() {
  return (
    <main className="page">
      <PageIntro label="Curriculum" title="48 lectures, one path.">
        <p>Accepted participants receive the full lecture notes in their learning space.</p>
      </PageIntro>
      {modules.map((m) => (
        <section className="block" key={m.key}>
          <p className="card-tag">{m.key} · lectures {m.first} to {m.first + m.lectures.length - 1}</p>
          <h2>{m.name}</h2>
          <ol className="lecture-list" start={m.first}>
            {m.lectures.map((title) => <li key={title}>{title}</li>)}
          </ol>
        </section>
      ))}
    </main>
  );
}
