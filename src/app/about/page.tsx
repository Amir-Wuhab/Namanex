import type { Metadata } from "next";
import { PageIntro } from "@/components/ui";
import { getTeam } from "@/lib/public-data";

export const metadata: Metadata = { title: "About", description: "The mission, vision and social-business model behind NamaNex." };

export default async function About() {
  const team = await getTeam();
  return (
    <main className="page">
      <PageIntro label="About NamaNex" title="A social business that grows people first.">
        <p>The name draws on Nama (نماء), a word for growth and development.</p>
      </PageIntro>
      <section className="block prose">
        <h2>Our mission</h2>
        <p>To develop capable, ethical, resilient, market-oriented people and help them transform feasible problems and ideas into sustainable startup and traditional businesses, services, and community economic opportunities in Ethiopia.</p>
        <h2>Our vision</h2>
        <p>To become an Ethiopian social-business ecosystem in which human capability, business knowledge, responsible capital, market access, and recycled returns continuously create opportunities for new generations.</p>
        <h2>What we hold to</h2>
        <ul>
          <li>Train before financing.</li>
          <li>Validate before scaling.</li>
          <li>Treat ethics and accountability as operational requirements, not slogans.</li>
          <li>Create market access, not only business plans.</li>
        </ul>
        <h2>No dividends</h2>
        <p>NamaNex is designed as a no-dividend social business. People are paid for their work, and any surplus goes back into training and future participants.</p>
        <h2>Part of the 3ZERO movement</h2>
        <p>NamaNex is a 3ZERO Club. Our training works toward zero net carbon emissions, zero wealth concentration and zero unemployment.</p>
      </section>
      {team.length > 0 && (
        <section className="block">
          <h2>The team</h2>
          <div className="cards">
            {team.map((p) => (
              <article className="card" key={p.id}><h3>{p.name}</h3><p className="card-tag">{p.title}</p><p>{p.bio}</p></article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
