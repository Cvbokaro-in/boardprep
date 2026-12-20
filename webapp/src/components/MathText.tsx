"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { plainMath, splitMath, typedMath } from "@/lib/mathText";

/*
 * Shows question text with its maths drawn properly: fractions, roots, powers, integrals, matrices.
 * The maths renderer (KaTeX, served from our own site) is only downloaded the first time a page really has a formula, and if
 * it cannot be downloaded the formula is still readable in plain characters, so a test never breaks because of it.
 */
type Draw = (tex: string, display: boolean) => string | null;
let draw: Draw | null = null;
let loading: Promise<Draw> | null = null;

const load = () =>
  (loading ??= import("@/lib/katexDraw").then((m) => (draw = m.drawFormula)).catch((err) => {
    loading = null; // try again for the next formula
    throw err;
  }));

const typed = (text: string): ReactNode[] =>
  typedMath(text).map((p, i) => {
    if (p.kind === "plain") return <Fragment key={i}>{p.value}</Fragment>;
    if (p.kind === "sup") return <sup key={i}>{p.value}</sup>;
    if (p.kind === "sub") return <sub key={i}>{p.value}</sub>;
    return (
      <span key={i} className="math-root">
        <svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 12.5 2.6 11 5.6 19 10 .4" />
        </svg>
        <span className="math-root-sign">√</span>
        <span className="math-root-in">{typed(p.value)}</span>
      </span>
    );
  });

export default function MathText({ text }: { text: string }) {
  const parts = splitMath(text);
  const hasFormula = parts.some((p) => p.kind !== "text");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!hasFormula || ready) return;
    let live = true;
    load().then(() => live && setReady(true), () => undefined);
    return () => {
      live = false;
    };
  }, [hasFormula, ready]);

  return (
    <span className="math-text">
      {parts.map((p, i) => {
        if (p.kind === "text") return <Fragment key={i}>{typed(p.value)}</Fragment>;
        const html = ready && draw ? draw(p.value, p.kind === "display") : null;
        if (html === null) return <Fragment key={i}>{typed(plainMath(`$${p.value}$`))}</Fragment>;
        // Safe: KaTeX escapes everything it is given, and runs with `trust: false`, so it cannot make links or load anything.
        return <span key={i} className={p.kind === "display" ? "math-block" : /\\begin|[\s\S]{90}/.test(p.value) ? "math-inline is-wide" : "math-inline"} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </span>
  );
}
