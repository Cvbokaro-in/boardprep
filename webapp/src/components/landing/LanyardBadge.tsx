"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";

export type IconKey = "code" | "db" | "server" | "shield" | "star" | "bolt";

export type TeamPerson = {
  n: number;
  name: string;
  role: string;
  label: string;
  icon: IconKey;
  x: number;
  y: number;
  tags: readonly string[];
  bio?: string;   // member's real bio text
  photo?: string; // optional portrait path in /public/team/, e.g. "/team/virat.jpg"
};

type Props = {
  person: TeamPerson;
  index: number;
  ropeLength: number;
  restingTilt: number;
  ropeDropValue?: MotionValue<number>;
  rippleValue?: MotionValue<number>;
  isHighlighted: boolean;
  isFlipped: boolean;
  skipMotion: boolean;
  onToggleFlip: (n: number) => void;
  onHoverChange: (n: number | null) => void;
  onActiveChange?: (n: number | null) => void;
  onRopePull?: (index: number, dx: number, dy: number, stretch: number) => void;
  onRopeRelease?: (index: number, dx: number, dy: number, stretch: number, vx: number) => void;
  registerCardRef?: (n: number, el: HTMLDivElement | null) => void;
};

/* Tight, controlled hard stretch limits so cards NEVER cover neighbors or hit the footer/navbar */
export const MAX_X = 48;          // ±48px max horizontal drag
export const MAX_DOWN = 45;       // +45px max downward pull
export const MAX_UP = 24;         // -24px max upward push
export const MAX_STRETCH = 58;    // 58px hard radial stretch limit
const AUTO_RELEASE_RAW = 96;      // Auto-release & snap back when user over-pulls past limit
const DRAG_CLICK_THRESHOLD = 6;   // <= 6px = click/tap flip, > 6px = drag/throw
const SLOT_OFFSET_Y = 14;         // Exact vertical center of .ly-slot inside card top edge

/* Physics springs */
const DROP_SPRING = { type: "spring" as const, stiffness: 120, damping: 14, mass: 1.1 };
const HOVER_SPRING = { type: "spring" as const, stiffness: 240, damping: 19 };
const FLIP_SPRING = { type: "spring" as const, stiffness: 185, damping: 22 };
const SNAP_SPRING = { type: "spring" as const, stiffness: 320, damping: 11, mass: 0.95 };
const WHIP_SPRING = { type: "spring" as const, stiffness: 290, damping: 10, mass: 0.95 };
const TILT_SPRING = { stiffness: 230, damping: 20, mass: 0.42 };

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Tight rubber-band resistance with hard per-axis and radial caps:
 * - x clamped asymptotically within ±48px
 * - y clamped asymptotically within [-24px, +45px]
 * - radial distance strictly capped at MAX_STRETCH = 58px
 */
function applyTightRubberBand(rawDx: number, rawDy: number): {
  dx: number;
  dy: number;
  stretch: number;
  hitLimit: boolean;
} {
  let dx = Math.sign(rawDx) * MAX_X * Math.tanh(Math.abs(rawDx) / (MAX_X * 1.15));
  let dy =
    rawDy < 0
      ? -MAX_UP * Math.tanh(Math.abs(rawDy) / (MAX_UP * 1.15))
      : MAX_DOWN * Math.tanh(rawDy / (MAX_DOWN * 1.15));

  const dist = Math.hypot(dx, dy);
  if (dist > MAX_STRETCH) {
    const s = MAX_STRETCH / dist;
    dx *= s;
    dy *= s;
  }

  const finalDist = Math.hypot(dx, dy);
  const rawDist = Math.hypot(rawDx, rawDy);
  const stretch = clamp(finalDist / MAX_STRETCH, 0, 1);
  const hitLimit = rawDist >= AUTO_RELEASE_RAW || finalDist >= MAX_STRETCH * 0.985;

  return { dx, dy, stretch, hitLimit };
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function VerifiedShieldIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l7 3v5c0 4.6-3 7.8-7 9-4-1.2-7-4.4-7-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

/* Crisp deterministic 7x7 mini QR SVG seeded by member number. */
function MiniQr({ seed }: { seed: number }) {
  const cells: Array<[number, number]> = [];
  const isFinder = (r: number, c: number) =>
    (r < 2 && c < 2) || (r < 2 && c >= 5) || (r >= 5 && c < 2);

  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if (isFinder(r, c)) {
        cells.push([c, r]);
        continue;
      }
      const hash = ((r * 13 + c * 29 + seed * 17) ^ (seed * 7 + r * 3)) % 11;
      if (hash === 0 || hash === 2 || hash === 5 || hash === 7 || hash === 9) {
        cells.push([c, r]);
      }
    }
  }

  return (
    <svg
      className="ly-qr"
      width="32"
      height="32"
      viewBox="0 0 7 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="0.88" height="0.88" rx="0.1" />
      ))}
    </svg>
  );
}

function RoleGlyph({ name }: { name: IconKey }) {
  const p = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {name === "code" && <path {...p} d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />}
      {name === "db" && (
        <g {...p}>
          <ellipse cx="12" cy="6" rx="7" ry="3" />
          <path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />
        </g>
      )}
      {name === "server" && (
        <g {...p}>
          <rect x="3" y="4" width="18" height="7" rx="2" />
          <rect x="3" y="13" width="18" height="7" rx="2" />
          <path d="M7 7.5h.01M7 16.5h.01" />
        </g>
      )}
      {name === "shield" && <path {...p} d="M12 3l8 3v6c0 4.5-3.3 7.8-8 9-4.7-1.2-8-4.5-8-9V6z" />}
      {name === "star" && (
        <path {...p} d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z" />
      )}
      {name === "bolt" && <path {...p} d="M13 3L5 13.5h6L10 21l8-10.5h-6z" />}
    </svg>
  );
}

export default function LanyardBadge({
  person,
  index,
  ropeLength,
  restingTilt,
  ropeDropValue,
  rippleValue,
  isHighlighted,
  isFlipped,
  skipMotion,
  onToggleFlip,
  onHoverChange,
  onActiveChange,
  onRopePull,
  onRopeRelease,
  registerCardRef,
}: Props) {
  const [hovered, setHovered] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const isMentor = person.n === 5;
  const initials = initialsOf(person.name);
  const showPortrait = Boolean(person.photo) && !portraitFailed;
  const restEndY = ropeLength + SLOT_OFFSET_Y;

  /* Elastic drag / bounce / whip MotionValues — ZERO React setState on mousemove or drag frames! */
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const whipRotate = useMotionValue(0);
  const fallbackRipple = useMotionValue(0);
  const fallbackRopeDrop = useMotionValue(0);
  const ripple = rippleValue ?? fallbackRipple;
  const ropeDrop = ropeDropValue ?? fallbackRopeDrop;

  /* Crisp pendulum tilt opposite pull direction + release whip + neighbor ripple */
  const dragRotate = useTransform([dragX, whipRotate, ripple], ([dx, wh, rp]) => {
    return clamp(-Number(dx) * 0.16 + Number(wh) + Number(rp), -14, 14);
  });

  /* Tight vertical quadratic Bezier cord anchored strictly above its own card */
  const ropeCorePath = useTransform([dragX, dragY, ripple, ropeDrop], ([dx, dy, rp, rDrop]) => {
    const startY = Number(rDrop);
    const x = Number(dx);
    const y = Math.max(startY + 18, restEndY + Number(dy) + startY * 0.35);
    const pull = Math.hypot(x, Number(dy));
    const slack = clamp(1 - pull / MAX_STRETCH, 0.08, 1);
    const qx = (x * 0.45 + (-x * 0.18 - Number(rp) * 1.4) * slack).toFixed(1);
    const qy = (startY + (y - startY) * 0.52).toFixed(1);
    return `M 0,${startY.toFixed(1)} Q ${qx},${qy} ${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const ropeShadowPath = useTransform([dragX, dragY, ripple, ropeDrop], ([dx, dy, rp, rDrop]) => {
    const startY = Number(rDrop);
    const x = Number(dx);
    const y = Math.max(startY + 18, restEndY + Number(dy) + startY * 0.35);
    const pull = Math.hypot(x, Number(dy));
    const slack = clamp(1 - pull / MAX_STRETCH, 0.08, 1);
    const qx = (x * 0.45 + (-x * 0.18 - Number(rp) * 1.4) * slack + 2.5).toFixed(1);
    const qy = (startY + (y - startY) * 0.52 + 2.5).toFixed(1);
    return `M 2.5,${startY.toFixed(1)} Q ${qx},${qy} ${(x + 2.5).toFixed(1)},${(y + 2.5).toFixed(1)}`;
  });

  const ropeEdgePath = useTransform([dragX, dragY, ripple, ropeDrop], ([dx, dy, rp, rDrop]) => {
    const startY = Number(rDrop);
    const x = Number(dx);
    const y = Math.max(startY + 18, restEndY + Number(dy) + startY * 0.35);
    const pull = Math.hypot(x, Number(dy));
    const slack = clamp(1 - pull / MAX_STRETCH, 0.08, 1);
    const qx = (x * 0.45 + (-x * 0.18 - Number(rp) * 1.4) * slack + 1.6).toFixed(1);
    const qy = (startY + (y - startY) * 0.52).toFixed(1);
    return `M 1.6,${startY.toFixed(1)} Q ${qx},${qy} ${(x + 1.6).toFixed(1)},${y.toFixed(1)}`;
  });

  const cardShiftY = useTransform([dragY, ropeDrop], ([dy, rDrop]) => {
    return Number(dy) + Number(rDrop) * 0.35;
  });

  /* Procedural brushed-metal specular reflection & rim glare */
  const rawMx = useMotionValue(0);
  const rawMy = useMotionValue(0);
  const rawSheenOpacity = useMotionValue(0);

  const mx = useSpring(rawMx, TILT_SPRING);
  const my = useSpring(rawMy, TILT_SPRING);
  const sheenOpacity = useSpring(rawSheenOpacity, { stiffness: 210, damping: 24 });

  const tiltX = useTransform(my, [-0.5, 0.5], [10, -10]);
  const tiltY = useTransform(mx, [-0.5, 0.5], [-10, 10]);

  const refX = useTransform(mx, [-0.5, 0.5], [88, 12]);
  const refY = useTransform(my, [-0.5, 0.5], [88, 12]);
  const refAngle = useTransform(mx, [-0.5, 0.5], [105, 148]);
  const specularBg = useMotionTemplate`linear-gradient(${refAngle}deg, transparent 16%, rgba(255, 255, 255, 0.04) 32%, rgba(255, 255, 255, 0.2) 45%, rgba(255, 168, 112, 0.16) 53%, rgba(255, 255, 255, 0.04) 64%, transparent 80%), radial-gradient(240px circle at ${refX}% ${refY}%, rgba(255, 245, 232, 0.18), rgba(255, 94, 26, 0.08) 42%, transparent 72%)`;

  const rimX = useTransform(mx, [-0.5, 0.5], [0, 100]);
  const rimY = useTransform(my, [-0.5, 0.5], [0, 100]);
  const rimBg = useMotionTemplate`radial-gradient(200px circle at ${rimX}% ${rimY}%, rgba(255, 232, 208, 0.52), rgba(255, 94, 26, 0.34) 38%, transparent 72%)`;

  /* Ref-backed drag state so pointer moves never trigger React re-renders */
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    originX: 0,
    originY: 0,
    lastX: 0,
    lastY: 0,
    lastT: 0,
    vx: 0,
    vy: 0,
    moved: 0,
  });
  const animXRef = useRef<AnimationPlaybackControls | null>(null);
  const animYRef = useRef<AnimationPlaybackControls | null>(null);
  const animWhipRef = useRef<AnimationPlaybackControls | null>(null);
  const clearActiveTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      animXRef.current?.stop();
      animYRef.current?.stop();
      animWhipRef.current?.stop();
      if (clearActiveTimer.current) window.clearTimeout(clearActiveTimer.current);
    };
  }, []);

  const resetTilt = useCallback(() => {
    rawMx.set(0);
    rawMy.set(0);
    rawSheenOpacity.set(0);
  }, [rawMx, rawMy, rawSheenOpacity]);

  const releaseAndSnap = useCallback(
    (targetEl: HTMLDivElement | null, pointerId: number, autoTriggered = false) => {
      const d = dragRef.current;
      if (!d.active || d.pointerId !== pointerId) return;
      d.active = false;
      targetEl?.releasePointerCapture?.(pointerId);

      const isClick = !autoTriggered && d.moved <= DRAG_CLICK_THRESHOLD;
      if (isClick) {
        onToggleFlip(person.n);
        resetTilt();
      }

      const curX = dragX.get();
      const curY = dragY.get();
      const curDist = Math.hypot(curX, curY);
      const stretch = clamp(curDist / MAX_STRETCH, 0, 1);

      if (skipMotion) {
        dragX.set(0);
        dragY.set(0);
        whipRotate.set(0);
        onRopeRelease?.(index, 0, 0, 0, 0);
        onActiveChange?.(null);
        return;
      }

      if (isClick) {
        animXRef.current = animate(dragX, 0, SNAP_SPRING);
        animYRef.current = animate(dragY, 0, SNAP_SPRING);
        onRopeRelease?.(index, 0, 0, 0.06, 0);
        return;
      }

      // Proportional bounce-back energy: hitting the limit snaps sharply & bounces 2–3 times
      const energy = Math.pow(stretch, 1.15);
      const snapSpeed = energy * 920;
      const nx = curDist > 0.5 ? -curX / curDist : 0;
      const ny = curDist > 0.5 ? -curY / curDist : -1;

      const launchVx = clamp(nx * snapSpeed + d.vx * 0.28, -1100, 1100);
      const launchVy = clamp(ny * snapSpeed + d.vy * 0.24, -1100, 820);

      animXRef.current = animate(dragX, 0, { ...SNAP_SPRING, velocity: launchVx });
      animYRef.current = animate(dragY, 0, { ...SNAP_SPRING, velocity: launchVy });

      // Crisp damped pendulum rotation kick opposite the pull direction
      const whipKick = clamp((-curX / MAX_STRETCH) * 11, -12, 12);
      whipRotate.set(whipKick * 0.7);
      animWhipRef.current = animate(whipRotate, 0, { ...WHIP_SPRING, velocity: whipKick * 9 });

      onRopeRelease?.(index, curX, curY, stretch, d.vx);

      // Keep z-30 during the bounce, then cleanly return to resting z-10
      if (clearActiveTimer.current) window.clearTimeout(clearActiveTimer.current);
      clearActiveTimer.current = window.setTimeout(() => {
        if (!dragRef.current.active) onActiveChange?.(null);
      }, 650);
    },
    [dragX, dragY, index, onActiveChange, onRopeRelease, onToggleFlip, person.n, resetTilt, skipMotion, whipRotate]
  );

  const handlePointerEnter = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse") return;
      setHovered(true);
      onHoverChange(person.n);
      if (!skipMotion) {
        rawSheenOpacity.set(1);
        if (!dragRef.current.active) onRopePull?.(index, 0, 8, 0.14);
      }
    },
    [index, onHoverChange, onRopePull, person.n, rawSheenOpacity, skipMotion]
  );

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (clearActiveTimer.current) window.clearTimeout(clearActiveTimer.current);
      animXRef.current?.stop();
      animYRef.current?.stop();
      animWhipRef.current?.stop();

      const now = performance.now();
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        originX: e.clientX - dragX.get(),
        originY: e.clientY - dragY.get(),
        lastX: e.clientX,
        lastY: e.clientY,
        lastT: now,
        vx: 0,
        vy: 0,
        moved: 0,
      };
      onHoverChange(person.n);
      onActiveChange?.(person.n);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [dragX, dragY, onActiveChange, onHoverChange, person.n]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (skipMotion) return;

      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width && rect.height && e.pointerType === "mouse") {
        rawMx.set(clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5));
        rawMy.set(clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5));
        rawSheenOpacity.set(1);
      }

      const d = dragRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;

      const stepDx = e.clientX - d.lastX;
      const stepDy = e.clientY - d.lastY;
      d.moved += Math.hypot(stepDx, stepDy);

      const now = performance.now();
      const dt = Math.max(0.008, (now - d.lastT) / 1000);
      d.vx = d.vx * 0.5 + (stepDx / dt) * 0.5;
      d.vy = d.vy * 0.5 + (stepDy / dt) * 0.5;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.lastT = now;

      const rawDx = e.clientX - d.originX;
      const rawDy = e.clientY - d.originY;
      const { dx, dy, stretch, hitLimit } = applyTightRubberBand(rawDx, rawDy);

      dragX.set(dx);
      dragY.set(dy);
      onRopePull?.(index, dx, dy, stretch);

      // Auto-release & snap bounce immediately when pulled all the way to MAX_STRETCH
      if (hitLimit && d.moved > DRAG_CLICK_THRESHOLD) {
        releaseAndSnap(e.currentTarget, e.pointerId, true);
      }
    },
    [dragX, dragY, index, onRopePull, rawMx, rawMy, rawSheenOpacity, releaseAndSnap, skipMotion]
  );

  const handlePointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      releaseAndSnap(e.currentTarget, e.pointerId, false);
    },
    [releaseAndSnap]
  );

  const handlePointerLeave = useCallback(() => {
    setHovered(false);
    if (!dragRef.current.active) {
      onHoverChange(null);
      onRopePull?.(index, 0, 0, 0);
      resetTilt();
    }
  }, [index, onHoverChange, onRopePull, resetTilt]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onToggleFlip(person.n);
        resetTilt();
      }
    },
    [onToggleFlip, person.n, resetTilt]
  );

  const isRaised = hovered || isHighlighted;
  const idlePaused = skipMotion || isRaised || isFlipped;
  const swayCycle = 5.6 + (index % 6) * 0.52;
  const coreGradId = `ly-cord-core-${person.n}`;
  const sheenGradId = `ly-cord-sheen-${person.n}`;
  const blurId = `ly-cord-blur-${person.n}`;

  return (
    <div
      className={`ly-anchor${isRaised ? " is-raised" : ""}${isMentor ? " is-mentor" : ""}`}
      ref={(el) => registerCardRef?.(person.n, el)}
    >
      <motion.span
        className="ly-ceiling-eyelet"
        aria-hidden="true"
        style={{ y: ropeDrop }}
      />

      <svg
        className="ly-vert-rope"
        width="1"
        height="1"
        viewBox="0 0 1 1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={coreGradId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={restEndY}>
            <stop offset="0%" stopColor="var(--ly-cord-top)" />
            <stop offset="48%" stopColor="var(--ly-cord-mid)" />
            <stop offset="100%" stopColor="var(--ly-cord-bot)" />
          </linearGradient>
          <linearGradient id={sheenGradId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={restEndY}>
            <stop offset="0%" stopColor="var(--ly-cord-sheen-top)" />
            <stop offset="55%" stopColor="var(--ly-cord-sheen-mid)" />
            <stop offset="100%" stopColor="var(--ly-cord-sheen-bot)" />
          </linearGradient>
          <filter id={blurId} filterUnits="userSpaceOnUse" x="-120" y="-40" width="240" height="280">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>
        <motion.path
          d={ropeShadowPath}
          fill="none"
          stroke="var(--ly-cord-shadow)"
          strokeWidth="8"
          strokeLinecap="round"
          filter={`url(#${blurId})`}
        />
        <motion.path
          d={ropeCorePath}
          fill="none"
          stroke={`url(#${coreGradId})`}
          strokeWidth={isMentor ? "6" : "5.2"}
          strokeLinecap="round"
        />
        <motion.path
          d={ropeCorePath}
          fill="none"
          stroke={`url(#${sheenGradId})`}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <motion.path
          d={ropeEdgePath}
          fill="none"
          stroke={isMentor ? "var(--ly-cord-edge-mentor)" : "var(--ly-cord-edge)"}
          strokeWidth="0.85"
          strokeLinecap="round"
        />
      </svg>

      <div className="ly-card-drop" style={{ marginTop: `${ropeLength}px` }}>
        <motion.div
          className="ly-drag-layer"
          style={{
            x: dragX,
            y: cardShiftY,
            rotate: dragRotate,
            transformOrigin: `50% ${SLOT_OFFSET_Y}px`,
          }}
        >
          <motion.div
            className="ly-pivot"
            style={{ transformOrigin: `50% ${SLOT_OFFSET_Y}px` }}
            initial={
              skipMotion
                ? { opacity: 1, y: 0, rotate: restingTilt }
                : { opacity: 0, y: -18, rotate: restingTilt * 2 }
            }
            animate={{
              opacity: 1,
              y: isRaised ? -4 : 0,
              rotate: isRaised ? 0 : restingTilt,
              scale: isRaised ? 1.022 : 1,
            }}
            transition={
              isRaised
                ? HOVER_SPRING
                : { ...DROP_SPRING, delay: skipMotion ? 0 : index * 0.08 }
            }
          >
            {/* Subtle idle breeze sway (±0.6deg rotation, ±2px vertical) */}
            <motion.div
              className="ly-sway"
              style={{ transformOrigin: `50% ${SLOT_OFFSET_Y}px` }}
              animate={
                idlePaused
                  ? { rotate: 0, y: 0 }
                  : { rotate: [-0.6, 0.6, -0.6], y: [-2, 2, -2] }
              }
              transition={
                idlePaused
                  ? { duration: 0.34, ease: "easeOut" }
                  : {
                      duration: swayCycle,
                      ease: "easeInOut",
                      repeat: Infinity,
                      repeatType: "mirror",
                      delay: index * 0.4,
                    }
              }
            >
              <span className={`ly-knot${isMentor ? " is-mentor" : ""}`} aria-hidden="true" />

              <div
                className="ly-persp"
                role="button"
                tabIndex={0}
                aria-pressed={isFlipped}
                aria-label={`${person.name} — ${person.role}. Drag to stretch and swing, or ${isFlipped ? "click to show front." : "click to flip."}`}
                onPointerEnter={handlePointerEnter}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={handlePointerLeave}
                onFocus={() => {
                  onHoverChange(person.n);
                  onRopePull?.(index, 0, 8, 0.14);
                }}
                onBlur={() => {
                  onHoverChange(null);
                  onRopePull?.(index, 0, 0, 0);
                  resetTilt();
                }}
                onKeyDown={handleKeyDown}
              >
                <motion.div
                  className="ly-tilt"
                  style={
                    skipMotion
                      ? undefined
                      : { rotateX: isFlipped ? 0 : tiltX, rotateY: isFlipped ? 0 : tiltY }
                  }
                >
                  <motion.div
                    className="ly-flipper"
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={skipMotion ? { duration: 0 } : FLIP_SPRING}
                  >
                    {/* FRONT FACE */}
                    <div className={`ly-face ly-front${isMentor ? " is-mentor" : ""}`}>
                      <span className="ly-slot" aria-hidden="true" />
                      <span className="ly-grain" aria-hidden="true" />

                      <div className="ly-front-top">
                        <span className="ly-verified">
                          <VerifiedShieldIcon />
                          <span>Verified</span>
                        </span>
                        <span className={`ly-status${isMentor ? " is-mentor" : ""}`}>
                          <i aria-hidden="true" />
                          <span>{isMentor ? "Mentor" : "Active"}</span>
                        </span>
                      </div>

                      <div className={`ly-portrait${isMentor ? " is-mentor" : ""}`}>
                        {showPortrait ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={person.photo}
                            alt={person.name}
                            className="ly-portrait-img"
                            draggable={false}
                            decoding="async"
                            onError={() => setPortraitFailed(true)}
                          />
                        ) : (
                          <div className="ly-monogram" aria-hidden="true">
                            <span className="ly-monogram-ring" />
                            <span className="ly-monogram-glyph">
                              <RoleGlyph name={person.icon} />
                            </span>
                            <b className="ly-monogram-txt">{initials}</b>
                          </div>
                        )}
                      </div>

                      <div className="ly-identity">
                        <b className="ly-name">{person.name}</b>
                        <span className="ly-role">{person.role}</span>
                      </div>

                      <div className="ly-front-actions">
                        <span className="ly-flip-hint" aria-hidden="true">
                          Tap to flip
                        </span>
                      </div>

                      {!skipMotion && (
                        <>
                          <motion.span
                            className="ly-sheen"
                            aria-hidden="true"
                            style={{ opacity: sheenOpacity, background: specularBg }}
                          />
                          <motion.span
                            className="ly-rim"
                            aria-hidden="true"
                            style={{ opacity: sheenOpacity, background: rimBg }}
                          />
                        </>
                      )}
                    </div>

                    {/* BACK FACE */}
                    <div className={`ly-face ly-back${isMentor ? " is-mentor" : ""}`}>
                      <span className="ly-slot" aria-hidden="true" />
                      <span className="ly-grain" aria-hidden="true" />

                      <div className="ly-back-head">
                        <span className="ly-back-avatar" aria-hidden="true">
                          {showPortrait ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={person.photo} alt="" draggable={false} decoding="async" />
                          ) : (
                            initials
                          )}
                        </span>
                        <div className="ly-back-title">
                          <b>{person.name}</b>
                          <span>{person.role}</span>
                        </div>
                      </div>

                      <div className="ly-back-bio">
                        <small>BIO</small>
                        <p className={person.bio ? undefined : "is-empty"}>
                          {person.bio ?? "Bio coming soon."}
                        </p>
                      </div>

                      <div className="ly-tags" aria-label="Focus areas">
                        {person.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>

                      <div className="ly-back-foot">
                        <span className="ly-back-brand">
                          {isMentor ? "Mentor · BoardPrep" : "BoardPrep Team"}
                        </span>
                        <MiniQr seed={person.n} />
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
