import type { ReactNode } from "react";

export function PageIntro({ label, title, children }: { label: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-intro">
      <p className="eyebrow"><span className="eyebrow-line" /> {label}</p>
      <h1>{title}</h1>
      {children && <div className="page-lead">{children}</div>}
    </header>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {hint && <span className="field-hint">{hint}</span>}
      {children}
    </label>
  );
}

export function Options({ from }: { from: Record<string, string> }) {
  return Object.entries(from).map(([value, label]) => <option key={value} value={value}>{label}</option>);
}

export function Badge({ status, labels }: { status: string; labels: Record<string, string> }) {
  return <span className={`badge badge-${status}`}>{labels[status] ?? status}</span>;
}

export const Loading = () => <p className="loading" role="status">Loading…</p>;
