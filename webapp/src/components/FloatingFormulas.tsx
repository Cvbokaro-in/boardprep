"use client";

import { useEffect, useState } from "react";

/* Study symbols and formulas that float slowly upward behind the page. Positions, sizes and speeds are fixed (not random), so the
   layer looks the same on every visit. Skipped in Lite Mode and for reduced motion. */
const ITEMS = [
  "E = mc²", "a² + b² = c²", "π", "∑", "∫ f(x) dx", "H₂O", "√x", "sin θ", "F = ma", "x² − 4 = 0", "Δ", "CO₂ + H₂O",
  "V = IR", "log x", "∞", "y = mx + c", "÷", "%", "θ", "NaCl", "v = u + at", "cos²θ + sin²θ = 1", "α", "β",
];

export default function FloatingFormulas() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    setOn(root.dataset.lite !== "1" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  if (!on) return null;
  return (
    <div className="formulas" aria-hidden="true">
      {ITEMS.map((t, i) => (
        <span
          key={t}
          className={`formula f${i % 4}`}
          style={{
            left: `${(i * 37) % 96}%`,
            fontSize: `${1 + ((i * 7) % 9) / 6}rem`,
            animationDuration: `${34 + ((i * 11) % 26)}s`,
            animationDelay: `-${(i * 5) % 40}s`,
          }}
        >
          {t}
        </span>
      ))}
    </div>
  );
}
