import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/components/Logo";
import { LEGAL } from "@/config/legal";
import "@/styles/legal.css";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Shows [bracketed] text highlighted, so unfilled contact details are easy to see. */
export function Fill({ children }: { children: string }) {
  const parts = children.split(/(\[[^\]]+\])/g);
  return (
    <>
      {parts.map((p, i) => (p.startsWith("[") ? <mark key={i} className="legal-todo">{p}</mark> : <span key={i}>{p}</span>))}
    </>
  );
}

export function ContactCard() {
  return (
    <address className="legal-contact">
      <strong>{LEGAL.school}</strong>
      <span><Fill>{LEGAL.address}</Fill></span>
      <span>Email: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></span>
      <span>Contact person: <Fill>{LEGAL.officer}</Fill></span>
      <span>Please write to us by email. We aim to reply within 30 days.</span>
    </address>
  );
}

export default function LegalPage({
  title,
  lead,
  summary,
  sections,
  other,
}: {
  title: string;
  lead: string;
  summary?: string[];
  sections: LegalSection[];
  other: { href: string; label: string };
}) {
  return (
    <main className="legal">
      <header className="legal-top">
        <Link href="/" className="legal-brand" aria-label="BoardPrep home">
          <Logo />
          <span>{LEGAL.app}</span>
        </Link>
        <nav aria-label="Legal pages">
          <Link href={other.href}>{other.label}</Link>
          <Link href="/login">Log in</Link>
        </nav>
      </header>

      <div className="legal-wrap">
        <div className="legal-head">
          <p className="legal-kicker">{LEGAL.school}</p>
          <h1>{title}</h1>
          <p className="legal-lead">{lead}</p>
          <p className="legal-date">Last updated: {LEGAL.updated}</p>
        </div>

        {summary && (
          <aside className="legal-summary" aria-label="The short version">
            <h2>The short version</h2>
            <ul>
              {summary.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </aside>
        )}

        <div className="legal-cols">
          <nav className="legal-toc" aria-label="On this page">
            <p>On this page</p>
            <ol>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="legal-body">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                <h2 id={`${s.id}-h`}>
                  <span className="legal-n">{i + 1}</span>
                  {s.title}
                </h2>
                {s.body}
              </section>
            ))}
          </article>
        </div>

        <footer className="legal-foot">
          <Link href="/">Back to BoardPrep</Link>
          <Link href={other.href}>{other.label}</Link>
        </footer>
      </div>
    </main>
  );
}
