import Image from "next/image";
import Link from "next/link";
import { getAnnouncements, getOpenCohort } from "@/lib/public-data";
import { day } from "@/lib/labels";

const threeZeros = [
  {
    number: "01",
    title: "Zero net carbon emissions",
    description:
      "Encourage solutions that respect the environment and move communities toward a lower-carbon future.",
    color: "green",
  },
  {
    number: "02",
    title: "Zero wealth concentration",
    description:
      "Work toward ending poverty by widening access to opportunity and shared prosperity.",
    color: "gold",
  },
  {
    number: "03",
    title: "Zero unemployment",
    description:
      "Unleash universal entrepreneurship so more people can create meaningful work and economic value.",
    color: "charcoal",
  },
];

const learningPath = [
  {
    number: "01",
    title: "Build your foundation",
    description:
      "Develop self-awareness, confidence, discipline, and the ability to act with purpose.",
    label: "SELF",
  },
  {
    number: "02",
    title: "Find meaningful problems",
    description:
      "Observe your community, understand people’s needs, and test whether a problem is worth solving.",
    label: "PROBLEMS",
  },
  {
    number: "03",
    title: "Connect value to a market",
    description:
      "Shape a useful solution, learn how to reach customers, and build relationships that help it grow.",
    label: "MARKET",
  },
];

const audiences = [
  "University students",
  "High-school graduates",
  "Community business builders",
];

export default async function Home() {
  const [cohort, announcements] = await Promise.all([getOpenCohort(), getAnnouncements()]);
  const cohortNote = cohort
    ? `${cohort.name} is open for applications${cohort.apply_by ? ` until ${day(cohort.apply_by)}` : ""}`
    : "Starting with a focused pilot in Ethiopia";

  return (
    <main>

      <section className="hero" id="home">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> 3ZERO Club Training · NamaNex</p>
          <h1>Awaken potential.<br /><em>Build a better future.</em></h1>
          <p className="hero-description">
            We inspire, empower, and enable young changemakers to lead with an entrepreneurial spirit and create sustainable solutions for the challenges around them.
          </p>
          <div className="hero-actions">
            <Link className="button button-gold" href="/apply">Apply to the pilot <span aria-hidden="true">↗</span></Link>
            <a className="text-link" href="#mission">Discover our mission <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-note">
            <span className="note-dot" />
            <span>{cohortNote}</span>
          </div>
        </div>

        <div className="logo-panel">
          <Image
            className="namanex-logo"
            src="/namanex-logo.png"
            alt="NamaNex logo: an infinity symbol with a growing seedling and the words Awaken, Build, Flourish"
            width={1254}
            height={1330}
            priority
          />
          <p className="logo-caption">Awaken <span>·</span> Build <span>·</span> Flourish</p>
        </div>
        <div className="hero-bottom-rule" />
      </section>

      {announcements.length > 0 && (
        <section className="news-strip" aria-label="Announcements">
          {announcements.slice(0, 3).map((item) => (
            <article key={item.id}><h2>{item.title}</h2><p>{item.body}</p></article>
          ))}
        </section>
      )}

      <section className="mission-section" id="mission">
        <div className="mission-heading">
          <p className="eyebrow"><span className="eyebrow-line" /> Our mission</p>
          <h2>Inspire. Empower.<br /><em>Enable changemakers.</em></h2>
        </div>
        <div className="mission-copy">
          <p>
            Through structured community development and action-oriented social business projects, our club members ideate, create, and lead with an entrepreneurial spirit.
          </p>
          <p>
            Together, they design sustainable solutions to address pressing social and environmental challenges of our time.
          </p>
        </div>
        <div className="mission-signature"><span>NamaNex</span><i /></div>
      </section>

      <section className="vision-section" id="vision">
        <div className="vision-topline">
          <p className="eyebrow eyebrow-light">Our vision</p>
          <span className="vision-label">A World of Three Zeros</span>
        </div>
        <div className="vision-heading-row">
          <h2>Build toward a world<br /><em>where everyone can flourish.</em></h2>
          <p>
            We want to help accelerate the transition toward a World of Three Zeros: a future with a healthier planet, shared prosperity, and meaningful opportunity for all.
          </p>
        </div>
        <div className="zero-cards">
          {threeZeros.map((goal) => (
            <article className={`zero-card zero-${goal.color}`} key={goal.number}>
              <div className="zero-card-top"><span>{goal.number}</span><span className="zero-symbol" aria-hidden="true">∞</span></div>
              <h3>{goal.title}</h3>
              <p>{goal.description}</p>
            </article>
          ))}
        </div>
        <p className="vision-footnote">These are the goals we work toward through learning, community action, and social business.</p>
      </section>

      <section className="program-section" id="program">
        <div className="section-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow-line" /> The NamaNex learning path</p>
            <h2>Three stages.<br /><em>One connected journey.</em></h2>
          </div>
          <p className="section-intro">
            Participants build from inner capacity to real-world understanding, then learn to connect validated value with customers and relationships.
          </p>
        </div>

        <div className="path-cards">
          {learningPath.map((stage) => (
            <article className="path-card" key={stage.number}>
              <div className="card-topline"><span>{stage.number}</span><span>{stage.label}</span></div>
              <div className="card-symbol" aria-hidden="true">
                {stage.number === "01" ? "◉" : stage.number === "02" ? "⌕" : "↗"}
              </div>
              <h3>{stage.title}</h3>
              <p>{stage.description}</p>
              <span className="card-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
        <p className="curriculum-footnote"><Link className="text-link" href="/program/curriculum">See all 48 lectures <span aria-hidden="true">→</span></Link></p>
      </section>

      <section className="audience-section" id="who-can-apply">
        <div className="audience-copy">
          <p className="eyebrow eyebrow-light">Who the pilot is for</p>
          <h2>There’s more than<br /><em>one place to begin.</em></h2>
          <p>Whether you are exploring your first idea or already see a need in your community, NamaNex is designed to help you take the next step.</p>
          <Link className="button button-outline-light" href="/apply">See how to apply <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="audience-list">
          {audiences.map((audience, index) => (
            <div className="audience-item" key={audience}>
              <span className="audience-index">0{index + 1}</span>
              <span>{audience}</span>
              <span className="audience-arrow" aria-hidden="true">↗</span>
            </div>
          ))}
          <p className="audience-note">An existing business idea is welcome, but it isn’t required to apply.</p>
        </div>
      </section>

      <section className="journey-section">
        <div className="journey-heading">
          <p className="eyebrow"><span className="eyebrow-line" /> From application to next steps</p>
          <h2>A clear process.<br /><em>Support at every stage.</em></h2>
        </div>
        <div className="journey-steps">
          <div className="journey-step"><span className="step-number">01</span><div><strong>Apply</strong><p>Share your background and what brings you to NamaNex.</p></div></div>
          <div className="journey-step"><span className="step-number">02</span><div><strong>Learn</strong><p>Accepted participants receive access to their cohort’s learning space.</p></div></div>
          <div className="journey-step"><span className="step-number">03</span><div><strong>Develop</strong><p>Practice, get feedback, and shape an idea grounded in evidence.</p></div></div>
          <div className="journey-step"><span className="step-number">04</span><div><strong>Explore next steps</strong><p>Ideas can move to further assessment; training does not guarantee funding.</p></div></div>
        </div>
      </section>

      <section className="investor-strip">
        <div className="investor-icon" aria-hidden="true">✳</div>
        <div>
          <p className="eyebrow">For future partners</p>
          <h2>Interested in supporting the journey?</h2>
          <p>NamaNex is building its network of mentors, partners, and funders. Investor access is not open yet.</p>
        </div>
        <Link className="pending-pill" href="/partners">Register your interest</Link>
      </section>

      <section className="final-cta" id="apply">
        <p className="eyebrow eyebrow-light">Your next step starts here</p>
        <h2>Bring your curiosity.<br /><em>We’ll build from there.</em></h2>
        <p>Create an applicant account to learn more and apply to the NamaNex pilot.</p>
        <Link className="button button-gold" href="/apply">Apply to the pilot <span aria-hidden="true">↗</span></Link>
      </section>


    </main>
  );
}
