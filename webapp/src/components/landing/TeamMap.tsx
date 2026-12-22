"use client";

import { useEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { MotionConfig } from "motion/react";
import { useLite } from "@/lib/lite";
import LanyardBadge from "@/components/landing/LanyardBadge";
import TeamGroupPhoto from "@/components/landing/TeamGroupPhoto";
import { LanyardPhysics } from "@/components/landing/lanyardPhysics";
import { ONE_ROW, PEOPLE, TOTALS, TWO_ROWS, WIRE_PATH, WIRE_TAILS } from "@/components/landing/teamData";

/* The wire. Its viewBox is stretched sideways only: the box is always 96px tall, so 1 unit down is 1px on screen. */
function Wire({ className, cord }: { className: string; cord: Ref<SVGPathElement> }) {
  return (
    <svg className={`ly-wire ${className}`} viewBox="0 0 1280 96" preserveAspectRatio="none" aria-hidden="true">
      <path className="ly-wire-cord" d={WIRE_TAILS} vectorEffect="non-scaling-stroke" />
      <path ref={cord} className="ly-wire-cord" d={WIRE_PATH} vectorEffect="non-scaling-stroke" />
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
  const [physics] = useState(() => new LanyardPhysics());
  const wires = useRef<Array<SVGPathElement | null>>([null, null, null]); // the shared one, then the two tablet rows

  /* Tell the physics which badges share a rope, now and whenever the screen changes. */
  useEffect(() => {
    const tablet = window.matchMedia("(min-width: 768px) and (max-width: 1279.98px)");
    const arrange = () => {
      const rows = tablet.matches ? TWO_ROWS : ONE_ROW;
      physics.layout(rows.map((row, i) => ({ ...row, wire: wires.current[tablet.matches ? i + 1 : 0] })));
    };
    arrange();
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return; // phones resize when the address bar slides away
      width = window.innerWidth;
      arrange();
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      physics.rest();
    };
  }, [physics]);

  const row = (from: number, total: number, wire: number) => (
    <ul className="ly-row" style={{ "--this-total": total } as CSSProperties}>
      <li className="ly-row-wire" role="presentation"><Wire className="is-row" cord={(el) => { wires.current[wire] = el; }} /></li>
      {PEOPLE.slice(from, from + 3).map((p, i) => (
        <LanyardBadge
          key={p.n}
          person={p}
          index={from + i}
          highlighted={activeId === p.n}
          physics={physics}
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
            <p>Different minds, shared curiosity. <span className="ly-nowrap">A student-led</span> team with a manager.</p>
            <span className="ly-count">06 PEOPLE · ONE TEAM</span>
          </div>
        </div>

        <div className="ly-stage">
          <div className="ly-rack" style={rackStyle}>
            <Wire className="is-all" cord={(el) => { wires.current[0] = el; }} />
            {row(0, TOTALS.rowA, 1)}
            {row(3, TOTALS.rowB, 2)}
          </div>
        </div>

        <div className="ly-wrap">
          <div className="ly-micro">
            <span>THE PEOPLE MAKE THE WORK.</span>
            <span><span className="ly-for-mouse">HOVER TO FLIP · GRAB TO SWING</span><span className="ly-for-touch">TAP TO FLIP · HOLD TO SWING</span></span>
          </div>
        </div>
      </section>

      <TeamGroupPhoto activeId={activeId} onActive={setActiveId} />
    </MotionConfig>
  );
}
