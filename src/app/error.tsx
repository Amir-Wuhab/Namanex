"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page">
      <header className="page-intro">
        <h1>Something went wrong.</h1>
        <div className="page-lead"><p>Please try again. If it keeps happening, contact us.</p></div>
        <button className="btn btn-primary" onClick={reset}>Try again</button>
      </header>
    </main>
  );
}
