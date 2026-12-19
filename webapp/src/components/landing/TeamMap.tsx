"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { useLite } from "@/lib/lite";
import LanyardBadge, { type TeamPerson } from "@/components/landing/LanyardBadge";

/*
 * BoardPrep /team showcase:
 * - Hard stretch limit (152px) with progressive tanh rubber-band resistance beyond 70px.
 * - Proportional bounce-back energy (stretch^1.25 -> spring velocity up to ~1380px/s, stiffness: 270, damping: 10.5, mass: 1.1).
 * - Live main obsidian braided rope that dips sharply under the pulled card, snaps upward & vibrates on release,
 *   keeping every card's vertical cord eyelet mathematically pinned to the live Bezier curve.
 * - Proportional neighbor ripple sway (±1.5deg to ±3.0deg scaled by stretch ratio).
 */

const PEOPLE: TeamPerson[] = [
  {
    n: 1,
    name: "Bhargow Kumar",
    role: "Frontend developer",
    label: "Frontend",
    icon: "code",
    x: 26,
    y: 12,
    tags: ["Frontend", "UI", "Next.js"],
  },
  {
    n: 2,
    name: "Vaidik Dev Sen",
    role: "Database manager",
    label: "Database",
    icon: "db",
    x: 40,
    y: 20,
    tags: ["Database", "Schema", "SQL"],
  },
  {
    n: 5,
    name: "Sourav Sarkar",
    role: "Mentor",
    label: "Mentor",
    icon: "star",
    x: 50,
    y: 48,
    tags: ["Mentor", "Guidance", "Review"],
  },
  {
    n: 3,
    name: "Aditya Kumar",
    role: "Backend developer",
    label: "Backend",
    icon: "server",
    x: 62,
    y: 20,
    tags: ["Backend", "APIs", "Server"],
  },
  {
    n: 4,
    name: "Pragyan Prakhar",
    role: "Bug and security tester",
    label: "Testing & security",
    icon: "shield",
    x: 76,
    y: 12,
    tags: ["Testing", "Security", "QA"],
  },
  {
    n: 6,
    name: "Virat Kumar",
    role: "Performance & UI Systems",
    label: "Performance & UI",
    icon: "bolt",
    x: 50,
    y: 78,
    bio: "Optimizes site speed, caching systems, smooth motion, and cohesive dark-mode UI across BoardPrep so every dashboard feels instant on any device.",
    tags: ["Performance", "UI / Motion", "Caching"],
  },
];

// Gentle staggered vertical cord lengths (px)
const DESKTOP_ROPE_LEN = [58, 84, 104, 96, 80, 58] as const;
const TABLET_ROPE_LEN = [46, 62, 74, 46, 62, 50] as const;
const MOBILE_ROPE_LEN = [44, 56, 66, 56, 48, 44] as const;
const RESTING_TILTS = [-2.2, 1.5, -0.8, 1.5, -1.8, 2.0] as const;
const DEFAULT_T = [0.09, 0.252, 0.415, 0.585, 0.748, 0.91] as const;

const GROUP_PHOTO_PEOPLE: TeamPerson[] = PEOPLE.filter((p) => p.n !== 6);
const DEMO_PEOPLE: TeamPerson[] = [
  { ...PEOPLE.find((p) => p.n === 1)!, x: 27.5, y: 6.7 },
  { ...PEOPLE.find((p) => p.n === 2)!, x: 42.4, y: 22.7 },
  { ...PEOPLE.find((p) => p.n === 3)!, x: 59.8, y: 10.7 },
  { ...PEOPLE.find((p) => p.n === 4)!, x: 77, y: 19.6 },
];

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const MAIN_W = 1280;
const MAIN_Y0 = 14; // Resting y inside viewBox="0 0 1280 90"
const MAIN_SNAP_SPRING = { type: "spring" as const, stiffness: 260, damping: 12, mass: 1.0 };
const RIPPLE_SPRING = { type: "spring" as const, stiffness: 190, damping: 10, mass: 0.95 };

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/* Computes the exact vertical drop offset of the live main rope at horizontal fraction t */
function useMainRopeDrop(
  t: number,
  mainCx: MotionValue<number>,
  mainCy: MotionValue<number>
) {
  return useTransform([mainCx, mainCy], ([, cy]) => {
    // At resting cy = MAIN_Y0 -> 0px drop; exact quadratic Bezier sag offset at fraction t
    return 2 * (1 - t) * t * (Number(cy) - MAIN_Y0);
  });
}

function DesktopCordSlot({
  person,
  idx,
  t,
  mainCx,
  mainCy,
  rippleValue,
  zIndex,
  isHighlighted,
  isFlipped,
  skipMotion,
  onToggleFlip,
  onHoverChange,
  onActiveChange,
  onRopePull,
  onRopeRelease,
  registerSlotRef,
  registerCardRef,
}: {
  person: TeamPerson;
  idx: number;
  t: number;
  mainCx: MotionValue<number>;
  mainCy: MotionValue<number>;
  rippleValue: MotionValue<number>;
  zIndex: number;
  isHighlighted: boolean;
  isFlipped: boolean;
  skipMotion: boolean;
  onToggleFlip: (n: number) => void;
  onHoverChange: (n: number | null) => void;
  onActiveChange: (n: number | null) => void;
  onRopePull: (index: number, dx: number, dy: number, stretch: number) => void;
  onRopeRelease: (index: number, dx: number, dy: number, stretch: number, vx: number) => void;
  registerSlotRef: (el: HTMLDivElement | null) => void;
  registerCardRef: (n: number, el: HTMLDivElement | null) => void;
}) {
  const ropeDropValue = useMainRopeDrop(t, mainCx, mainCy);
  const isMentor = person.n === 5;

  return (
    <div
      ref={registerSlotRef}
      className={`ly-flex-slot${isMentor ? " is-mentor-slot" : ""}`}
      style={{ zIndex }}
    >
      <LanyardBadge
        person={person}
        index={idx}
        ropeLength={DESKTOP_ROPE_LEN[idx]}
        restingTilt={RESTING_TILTS[idx] ?? 0}
        ropeDropValue={ropeDropValue}
        rippleValue={rippleValue}
        isHighlighted={isHighlighted}
        isFlipped={isFlipped}
        skipMotion={skipMotion}
        onToggleFlip={onToggleFlip}
        onHoverChange={onHoverChange}
        onActiveChange={onActiveChange}
        onRopePull={onRopePull}
        onRopeRelease={onRopeRelease}
        registerCardRef={registerCardRef}
      />
    </div>
  );
}

export default function TeamMap() {
  const [edit, setEdit] = useState(false);
  const [demo, setDemo] = useState(false);
  const [picked, setPicked] = useState<{ x: number; y: number } | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [slotTs, setSlotTs] = useState<number[]>([...DEFAULT_T]);

  const imgRef = useRef<HTMLImageElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const desktopRowRef = useRef<HTMLDivElement>(null);
  const slotElsRef = useRef<Array<HTMLDivElement | null>>([]);
  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const mainAnimRef = useRef<AnimationPlaybackControls | null>(null);

  const lite = useLite();
  const reduced = useReducedMotion();
  const skipMotion = lite || Boolean(reduced);

  /* Live main rope control point MotionValues — ZERO setState on drag/animation frames! */
  const mainCxRaw = useMotionValue(MAIN_W / 2);
  const mainCx = useSpring(mainCxRaw, { stiffness: 180, damping: 14, mass: 1.0 });
  const mainCy = useMotionValue(MAIN_Y0);

  const mainRopePath = useTransform([mainCx, mainCy], ([cx, cy]) => {
    return `M 0,${MAIN_Y0} Q ${Number(cx).toFixed(1)},${Number(cy).toFixed(1)} ${MAIN_W},${MAIN_Y0}`;
  });
  const mainRopeShadow = useTransform([mainCx, mainCy], ([cx, cy]) => {
    return `M 0,${MAIN_Y0 + 3} Q ${Number(cx).toFixed(1)},${(Number(cy) + 4).toFixed(1)} ${MAIN_W},${MAIN_Y0 + 3}`;
  });
  const mainRopeEdge = useTransform([mainCx, mainCy], ([cx, cy]) => {
    return `M 0,${MAIN_Y0 - 1.2} Q ${Number(cx).toFixed(1)},${(Number(cy) - 1.2).toFixed(1)} ${MAIN_W},${MAIN_Y0 - 1.2}`;
  });

  /* Per-card neighbor ripple sway MotionValues */
  const r0 = useMotionValue(0);
  const r1 = useMotionValue(0);
  const r2 = useMotionValue(0);
  const r3 = useMotionValue(0);
  const r4 = useMotionValue(0);
  const r5 = useMotionValue(0);
  const rippleValues = [r0, r1, r2, r3, r4, r5];
  const rippleAnimsRef = useRef<Array<AnimationPlaybackControls | null>>([null, null, null, null, null, null]);

  useEffect(() => {
    return () => {
      mainAnimRef.current?.stop();
      rippleAnimsRef.current.forEach((a) => a?.stop());
    };
  }, []);

  /* Measure each Flexbox slot's exact horizontal fraction (only on mount/resize) */
  useEffect(() => {
    const row = desktopRowRef.current;
    if (!row) return;
    const measure = () => {
      const rw = row.offsetWidth;
      if (!rw) return;
      const next = PEOPLE.map((_, i) => {
        const el = slotElsRef.current[i];
        if (!el) return DEFAULT_T[i];
        return Math.max(0.04, Math.min(0.96, (el.offsetLeft + el.offsetWidth / 2) / rw));
      });
      setSlotTs((prev) =>
        prev.every((val, i) => Math.abs(val - next[i]) < 0.001) ? prev : next
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    return () => ro.disconnect();
  }, []);

  const triggerRipples = useCallback(
    (sourceIdx: number, stretch: number, dirSign: number) => {
      if (skipMotion) return;
      // Direct neighbors swing ±1.5deg to ±3.0deg proportional to stretch ratio
      const primaryDeg = 1.5 + stretch * 1.5;
      const secondaryDeg = 0.55 + stretch * 0.7;
      const targets: Array<[number, number]> = [
        [sourceIdx - 1, -dirSign * primaryDeg],
        [sourceIdx + 1, dirSign * primaryDeg],
        [sourceIdx - 2, -dirSign * secondaryDeg],
        [sourceIdx + 2, dirSign * secondaryDeg],
      ];
      for (const [idx, kick] of targets) {
        if (idx < 0 || idx >= rippleValues.length) continue;
        rippleAnimsRef.current[idx]?.stop();
        const mv = rippleValues[idx];
        rippleAnimsRef.current[idx] = animate(mv, kick, {
          duration: 0.14,
          ease: "easeOut",
          onComplete: () => {
            rippleAnimsRef.current[idx] = animate(mv, 0, {
              ...RIPPLE_SPRING,
              velocity: -kick * 10,
            });
          },
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [skipMotion]
  );

  const handleRopePull = useCallback(
    (sourceIdx: number, dx: number, dy: number, stretch: number) => {
      if (skipMotion) return;
      mainAnimRef.current?.stop();
      if (stretch <= 0 && dx === 0 && dy === 0) {
        mainCxRaw.set(MAIN_W / 2);
        mainAnimRef.current = animate(mainCy, MAIN_Y0, MAIN_SNAP_SPRING);
        return;
      }
      const t = slotTs[sourceIdx] ?? DEFAULT_T[sourceIdx] ?? 0.5;
      mainCxRaw.set(MAIN_W / 2 + (t * MAIN_W - MAIN_W / 2) * 0.4 + dx * 0.25);
      // Max 12px sag on the main horizontal rope
      const targetDip = Math.max(-5, Math.min(12, dy * 0.2 + stretch * 4));
      mainCy.set(MAIN_Y0 + targetDip);
    },
    [mainCxRaw, mainCy, skipMotion, slotTs]
  );

  const handleRopeRelease = useCallback(
    (sourceIdx: number, dx: number, _dy: number, stretch: number, vx: number) => {
      if (skipMotion) {
        mainCxRaw.set(MAIN_W / 2);
        mainCy.set(MAIN_Y0);
        return;
      }
      mainCxRaw.set(MAIN_W / 2);
      mainAnimRef.current?.stop();
      // Snap main rope upward and oscillate smoothly (stiffness: 260, damping: 12)
      const snapUpVel = -Math.pow(stretch, 1.1) * 420;
      mainAnimRef.current = animate(mainCy, MAIN_Y0, {
        ...MAIN_SNAP_SPRING,
        velocity: snapUpVel,
      });

      if (stretch > 0.08) {
        const dirSign = Math.sign(vx || dx) || 1;
        triggerRipples(sourceIdx, stretch * 0.75, dirSign);
      }
    },
    [mainCxRaw, mainCy, skipMotion, triggerRipples]
  );

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setEdit(q.has("place"));
    setDemo(q.has("demo"));
  }, []);

  const photoSrc = demo ? "/team/example-team.jpg" : "/team/team.jpg";

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setPhotoLoaded(true);
    } else {
      setPhotoLoaded(false);
    }
  }, [photoSrc]);

  const onPhoto = demo ? DEMO_PEOPLE : GROUP_PHOTO_PEOPLE;

  const handleToggleFlip = useCallback((n: number) => {
    setFlippedMap((prev) => ({ ...prev, [n]: !prev[n] }));
  }, []);

  const handleHoverChange = useCallback((n: number | null) => {
    setActiveId(n);
  }, []);

  const handleActiveChange = useCallback((n: number | null) => {
    setDraggingId(n);
  }, []);

  const registerCardRef = useCallback((n: number, el: HTMLDivElement | null) => {
    cardRefs.current[n] = el;
  }, []);

  const focusHangingBadge = useCallback(
    (n: number) => {
      setActiveId(n);
      const idx = PEOPLE.findIndex((p) => p.n === n);
      if (idx >= 0) triggerRipples(idx, 0.45, 1);
      const target = cardRefs.current[n];
      if (target) {
        target.scrollIntoView({ behavior: skipMotion ? "auto" : "smooth", block: "center", inline: "center" });
      } else {
        stageRef.current?.scrollIntoView({ behavior: skipMotion ? "auto" : "smooth", block: "center" });
      }
    },
    [skipMotion, triggerRipples]
  );

  return (
    <>
      <section className="ly-hero" aria-labelledby="team-h">
        <div className="ly-hero-bg" aria-hidden="true">
          <div className="ly-grid" />
          <div className="ly-glow ly-glow-top" />
          <div className="ly-glow ly-glow-wire" />
        </div>

        {/* Header Row with generous navbar clearance */}
        <div className="ly-wrap">
          <motion.div
            className="ly-header-row"
            initial={skipMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={skipMotion ? { duration: 0 } : { duration: 0.55, ease: EASE }}
          >
            <div className="ly-header-left">
              <span className="ly-eyebrow">OUR TEAM</span>
              <h1 id="team-h">Meet the people behind the work.</h1>
            </div>
            <div className="ly-header-right">
              <p>Different minds, shared curiosity. A student-led team with a mentor.</p>
              <span className="ly-count-pill">06 PEOPLE · ONE TEAM</span>
            </div>
          </motion.div>
        </div>

        {/* Live Main Rope + Smooth Vertical Woven Lanyard Cords Stage */}
        <div ref={stageRef} className="ly-stage-outer">
          {/* Desktop (>= 1200px): dynamic curving main rope + 6 vertical woven cords */}
          <div className="ly-stage-desktop">
            <svg
              className="ly-main-rope"
              viewBox="0 0 1280 90"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="ly-main-cord-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="transparent" />
                  <stop offset="10%" stopColor="var(--ly-cord-mid)" />
                  <stop offset="50%" stopColor="var(--ly-cord-top)" />
                  <stop offset="90%" stopColor="var(--ly-cord-mid)" />
                  <stop offset="100%" stopColor="transparent" />
                </linearGradient>
                <filter id="ly-main-cord-blur" x="-4%" y="-40%" width="108%" height="200%">
                  <feGaussianBlur stdDeviation="2.5" />
                </filter>
              </defs>
              <motion.path
                d={mainRopeShadow}
                fill="none"
                stroke="var(--ly-cord-shadow)"
                strokeWidth="6"
                vectorEffect="non-scaling-stroke"
                filter="url(#ly-main-cord-blur)"
              />
              <motion.path
                d={mainRopePath}
                fill="none"
                stroke="url(#ly-main-cord-grad)"
                strokeWidth="4.2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <motion.path
                d={mainRopeEdge}
                fill="none"
                stroke="var(--ly-cord-edge)"
                strokeWidth="0.9"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <div className="ly-desktop-row" ref={desktopRowRef}>
              {PEOPLE.map((person, idx) => (
                <DesktopCordSlot
                  key={person.n}
                  person={person}
                  idx={idx}
                  t={slotTs[idx] ?? DEFAULT_T[idx]}
                  mainCx={mainCx}
                  mainCy={mainCy}
                  rippleValue={rippleValues[idx]}
                  zIndex={draggingId === person.n || activeId === person.n ? 30 : person.n === 5 ? 12 : 10}
                  isHighlighted={activeId === person.n || draggingId === person.n}
                  isFlipped={Boolean(flippedMap[person.n])}
                  skipMotion={skipMotion}
                  onToggleFlip={handleToggleFlip}
                  onHoverChange={handleHoverChange}
                  onActiveChange={handleActiveChange}
                  onRopePull={handleRopePull}
                  onRopeRelease={handleRopeRelease}
                  registerSlotRef={(el) => {
                    slotElsRef.current[idx] = el;
                  }}
                  registerCardRef={registerCardRef}
                />
              ))}
            </div>
          </div>

          {/* Tablet (768px - 1199px): balanced 3 + 3 rows with vertical cords */}
          <div className="ly-stage-tablet">
            <div className="ly-tablet-row">
              <span className="ly-ceiling-line" aria-hidden="true" />
              {PEOPLE.slice(0, 3).map((person, idx) => (
                <LanyardBadge
                  key={`tab-${person.n}`}
                  person={person}
                  index={idx}
                  ropeLength={TABLET_ROPE_LEN[idx]}
                  restingTilt={RESTING_TILTS[idx] ?? 0}
                  isHighlighted={activeId === person.n}
                  isFlipped={Boolean(flippedMap[person.n])}
                  skipMotion={skipMotion}
                  onToggleFlip={handleToggleFlip}
                  onHoverChange={handleHoverChange}
                />
              ))}
            </div>
            <div className="ly-tablet-row">
              <span className="ly-ceiling-line" aria-hidden="true" />
              {PEOPLE.slice(3).map((person, idx) => (
                <LanyardBadge
                  key={`tab-${person.n}`}
                  person={person}
                  index={idx + 3}
                  ropeLength={TABLET_ROPE_LEN[idx + 3]}
                  restingTilt={RESTING_TILTS[idx + 3] ?? 0}
                  isHighlighted={activeId === person.n}
                  isFlipped={Boolean(flippedMap[person.n])}
                  skipMotion={skipMotion}
                  onToggleFlip={handleToggleFlip}
                  onHoverChange={handleHoverChange}
                />
              ))}
            </div>
          </div>

          {/* Mobile (< 768px): horizontal swipe scroll-snap gallery with vertical cords */}
          <div className="ly-stage-mobile" aria-label="Swipeable team ID badges">
            <div className="ly-mobile-track">
              <span className="ly-ceiling-line" aria-hidden="true" />
              {PEOPLE.map((person, idx) => (
                <div key={`mob-${person.n}`} className="ly-mobile-item">
                  <LanyardBadge
                    person={person}
                    index={idx}
                    ropeLength={MOBILE_ROPE_LEN[idx]}
                    restingTilt={RESTING_TILTS[idx] ?? 0}
                    isHighlighted={activeId === person.n}
                    isFlipped={Boolean(flippedMap[person.n])}
                    skipMotion={skipMotion}
                    onToggleFlip={handleToggleFlip}
                    onHoverChange={handleHoverChange}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Clean bottom micro-copy row */}
        <div className="ly-wrap">
          <div className="ly-micro-row">
            <span>THE PEOPLE MAKE THE WORK.</span>
            <span>DRAG TO SWING · CLICK / TAP TO FLIP</span>
          </div>
        </div>
      </section>

      {/* Group Photo Showcase Below (preserves public/team/team.jpg, ?demo=1, ?place=1) */}
      <section className="ly-group-sec" aria-labelledby="group-h">
        <div className="ly-wrap">
          <motion.div
            className="ly-group-head"
            initial={skipMotion ? false : { opacity: 0, y: 18 }}
            whileInView={skipMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={skipMotion ? { duration: 0 } : { duration: 0.5, ease: EASE }}
          >
            <div>
              <span className="ly-eyebrow">GROUP PHOTO</span>
              <h2 id="group-h">One team, one frame</h2>
            </div>
            <p>
              Hover or select any role tag on the photo to highlight that member&rsquo;s pass above.
            </p>
          </motion.div>

          <motion.div
            className="tm-showcase-shell"
            initial={skipMotion ? false : { opacity: 0, y: 22 }}
            whileInView={skipMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.16 }}
            transition={skipMotion ? { duration: 0 } : { duration: 0.58, ease: EASE }}
          >
            <div
              className={`tm-frame${edit ? " is-placing" : ""}`}
              onClick={(e) => {
                if (!edit) return;
                const r = e.currentTarget.getBoundingClientRect();
                setPicked({
                  x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10,
                  y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10,
                });
              }}
            >
              <div className={`tm-stage${photoLoaded ? " is-hidden" : ""}`} aria-hidden="true">
                <div className="tm-stage-grid" />
                <svg className="tm-stage-lines" viewBox="0 0 1000 420" preserveAspectRatio="none">
                  <circle cx="500" cy="268" r="138" />
                  <circle cx="500" cy="268" r="245" />
                  <path d="M260 110 Q380 205 500 268" />
                  <path d="M400 148 Q450 212 500 268" />
                  <path d="M620 148 Q560 212 500 268" />
                  <path d="M760 110 Q640 205 500 268" />
                </svg>
                {onPhoto.map((p) => {
                  const isMentor = p.n === 5;
                  return (
                    <span
                      key={p.n}
                      className={`tm-node${isMentor ? " is-mentor" : ""}${activeId === p.n ? " is-active" : ""}`}
                      style={{ left: `${p.x}%`, top: `${p.y + (isMentor ? 14 : 15)}%` }}
                    >
                      {initialsOf(p.name)}
                    </span>
                  );
                })}
                {!demo && (
                  <span className="tm-stage-caption">
                    <span>Photo slot:</span>
                    <code>public/team/team.jpg</code>
                  </span>
                )}
              </div>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                className={`tm-photo-img${photoLoaded ? " is-loaded" : ""}`}
                src={photoSrc}
                alt="The BoardPrep team: the mentor in front, four students behind"
                decoding="async"
                onLoad={() => setPhotoLoaded(true)}
                onError={() => setPhotoLoaded(false)}
              />

              {photoLoaded && <div className="tm-vignette" aria-hidden="true" />}

              {onPhoto.map((p) => {
                const num = String(p.n).padStart(2, "0");
                const isMentor = p.n === 5;
                const isActive = activeId === p.n;
                return (
                  <button
                    key={p.n}
                    type="button"
                    className={`tm-pill${isMentor ? " is-mentor" : ""}${isActive ? " is-active" : ""}`}
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    onMouseEnter={() => {
                      setActiveId(p.n);
                      const idx = PEOPLE.findIndex((m) => m.n === p.n);
                      if (idx >= 0) triggerRipples(idx, 0.35, 1);
                    }}
                    onMouseLeave={() => {
                      setActiveId((cur) => (cur === p.n ? null : cur));
                    }}
                    onFocus={() => {
                      setActiveId(p.n);
                    }}
                    onBlur={() => {
                      setActiveId((cur) => (cur === p.n ? null : cur));
                    }}
                    onClick={(e) => {
                      if (edit) return;
                      e.stopPropagation();
                      focusHangingBadge(p.n);
                    }}
                    aria-label={`${num} ${p.label}: ${p.name}. Highlight badge above.`}
                  >
                    <em>{num}</em>
                    <span>{p.label}</span>
                  </button>
                );
              })}

              {edit && picked && (
                <div className="tm-readout" role="status" aria-live="polite">
                  x: {picked.x} , y: {picked.y}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
}
