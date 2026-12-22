"use client";

/* Slow flowing wave lines along the bottom of the page. Pure SVG and CSS, so it costs almost nothing. */
const wave = (amp: number, y: number) => {
  let d = `M0 ${y}`;
  for (let x = 0; x <= 2400; x += 300) d += ` Q${x + 75} ${y - amp} ${x + 150} ${y} T${x + 300} ${y}`;
  return d;
};

export default function FlowWaves() {
  return (
    <div className="flow" aria-hidden="true">
      {[
        { amp: 60, y: 120, cls: "w1" },
        { amp: 45, y: 150, cls: "w2" },
        { amp: 75, y: 100, cls: "w3" },
      ].map((w) => (
        <svg key={w.cls} className={`flow-wave ${w.cls}`} viewBox="0 0 2400 220" preserveAspectRatio="none">
          <path d={wave(w.amp, w.y)} fill="none" strokeWidth="2.5" />
        </svg>
      ))}
    </div>
  );
}
