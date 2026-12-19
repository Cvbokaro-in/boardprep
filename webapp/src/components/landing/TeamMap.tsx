"use client";

import { useState, type CSSProperties } from "react";
import { MotionConfig } from "motion/react";
import { useLite } from "@/lib/lite";
import LanyardBadge from "@/components/landing/LanyardBadge";
import TeamGroupPhoto from "@/components/landing/TeamGroupPhoto";
import { PEOPLE, TOTALS, WIRE_PATH } from "@/components/landing/teamData";

/* The wire. Its viewBox is stretched sideways only: the box is always 96px tall, so 1 unit down is 1px on screen. */
function Wire({ className }: { className: string }) {
  return (
    <svg className={`ly-wire ${className}`} viewBox="0 0 1280 96" preserveAspectRatio="none" aria-hidden="true">
      <path className="ly-wire-cord" d={WIRE_PATH} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const rackStyle = {
  "--total": TOTALS.all,
  "--row-total": TOTALS.row,
} as CSSProperties;

/*
 * The hanging gallery. The six badges are in the page once; team.css decides whether they share one wire
 * (desktop, and the phone's swipe track) or hang three and three (tablet).
 */
export default function TeamMap() {
  const [activeId, setActiveId] = useState<number | null>(null);
  const lite = useLite();

  const row = (from: number, total: number) => (
    <ul className="ly-row" style={{ "--this-total": total } as CSSProperties}>
      <li className="ly-row-wire" role="presentation"><Wire className="is-row" /></li>
      {PEOPLE.slice(from, from + 3).map((p, i) => (
        <LanyardBadge
          key={p.n}
          person={p}
          index={from + i}
          highlighted={activeId === p.n}
        />
      ))}
    </ul>
  );

  return (
    <MotionConfig reducedMotion={lite ? "always" : "user"}>
      <section className="ly-hero" aria-labelledby="team-h">
        <div className="ly-hero-bg" aria-hidden="true" />

        <div className="ly-wrap ly-head">
          <div>
            <span className="ly-eyebrow">OUR SCHOOL · THE PEOPLE</span>
            <h1 id="team-h">Meet the people <span>behind the work.</span></h1>
          </div>
          <div className="ly-head-side">
            <p>Different minds, shared curiosity. <span className="ly-nowrap">A student-led</span> team with a mentor.</p>
            <span className="ly-count">06 PEOPLE · ONE TEAM</span>
          </div>
        </div>

        <div className="ly-stage">
          <div className="ly-rack" style={rackStyle}>
            <Wire className="is-all" />
            {row(0, TOTALS.rowA)}
            {row(3, TOTALS.rowB)}
          </div>
        </div>

        <div className="ly-wrap">
          <div className="ly-micro">
            <span>THE PEOPLE MAKE THE WORK.</span>
            <span>HOVER TO SHIMMER · CLICK / TAP TO FLIP</span>
          </div>
        </div>
      </section>

      <TeamGroupPhoto activeId={activeId} onActive={setActiveId} />
    </MotionConfig>
  );
}
