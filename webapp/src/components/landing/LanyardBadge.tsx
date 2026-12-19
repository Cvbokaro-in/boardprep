"use client";

import { memo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { animate, motion, useMotionValue, useReducedMotionConfig, useSpring, useTransform } from "motion/react";
import TeamOwl, { tileOf } from "@/components/landing/TeamOwl";
import { RESTING_TILTS, SCALES, SLOTS, type TeamPerson } from "@/components/landing/teamData";

const DROP = { type: "spring", stiffness: 120, damping: 14 } as const;
const FLIP = { type: "spring", stiffness: 150, damping: 19 } as const;
const PENDULUM = { type: "spring", stiffness: 75, damping: 5.5, mass: 1 } as const;
const FOLLOW = { stiffness: 220, damping: 24, mass: 0.5 };
const LEAN = { stiffness: 70, damping: 8, mass: 1 };
const MAX_TILT = 6; // degrees of 3D tilt under the pointer
const MAX_LEAN = 4.5; // degrees the pass leans away from the pointer
const MAX_KICK = 115; // degrees per second a fast pointer can knock it

/* A stylized QR mark: three finder squares plus a fixed pattern per person. Decorative, it does not scan. */
const QR_SIZE = 15;
function qrPath(seed: number) {
  const inFinder = (r: number, c: number) => (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c < 6);
  let d = "";
  let s = seed * 7919 + 17;
  for (let r = 0; r < QR_SIZE; r++) {
    for (let c = 0; c < QR_SIZE; c++) {
      s = (s * 1103515245 + 12345) % 2147483648;
      if (!inFinder(r, c) && (s >> 12) % 100 < 50) d += `M${c} ${r}h1v1h-1z`;
    }
  }
  for (const [x, y] of [[0, 0], [10, 0], [0, 10]]) {
    d += `M${x} ${y}h5v5h-5zM${x + 1} ${y + 1}v3h3v-3zM${x + 2} ${y + 2}h1v1h-1z`;
  }
  return d;
}

const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

type Props = { person: TeamPerson; index: number; highlighted: boolean };

/*
 * One ID pass on its thread. Two hinges: the knot on the wire (swing) and the clip on the card (hinge).
 * A fixed, invisible button covers the card's resting place and takes every pointer and key event, so a card that is
 * swinging or turning edge-on never slips out from under the pointer and flickers.
 * Pointer moves only write motion values. React renders on enter, leave, focus and click.
 */
function LanyardBadge({ person, index, highlighted }: Props) {
  const [raised, setRaised] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const box = useRef<DOMRect | null>(null);
  const still = useReducedMotionConfig();

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, FOLLOW);
  const sy = useSpring(py, FOLLOW);
  const rotateX = useTransform(sy, [-0.5, 0.5], [MAX_TILT, -MAX_TILT]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-MAX_TILT, MAX_TILT]);
  const foilX = useTransform(sx, [-0.5, 0.5], ["-20%", "20%"]);
  const foilBackX = useTransform(sx, [-0.5, 0.5], ["20%", "-20%"]); // the back face is mirrored
  const foilY = useTransform(sy, [-0.5, 0.5], ["-16%", "16%"]);

  const kick = useMotionValue(0);
  const lean = useSpring(useTransform(px, [-0.5, 0.5], [-MAX_LEAN, MAX_LEAN]), LEAN);
  const swing = useTransform([kick, lean], ([k, l]: number[]) => k + l);
  const lag = useTransform(kick, (k) => k * 0.4); // the card trails its thread

  const up = raised || highlighted;
  const slot = SLOTS[index];
  const tilt = RESTING_TILTS[index];
  const photo = person.photo && !photoFailed ? person.photo : null;
  const num = String(person.n).padStart(2, "0");
  const bioId = `badge-bio-${person.n}`;

  /* Passing over a pass knocks it the way the pointer was going. */
  const knock = (e: PointerEvent) => {
    if (still) return;
    animate(kick, 0, { ...PENDULUM, velocity: clamp(kick.getVelocity() - e.movementX * 5, MAX_KICK) });
  };
  const track = (e: PointerEvent) => {
    const r = box.current;
    if (!r || still || e.pointerType !== "mouse") return;
    px.set(clamp((e.clientX - r.left) / r.width - 0.5, 0.5));
    py.set(clamp((e.clientY - r.top) / r.height - 0.5, 0.5));
  };

  const face = (uid: string) =>
    photo ? (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={photo} alt="" draggable={false} decoding="async" onError={() => setPhotoFailed(true)} />
    ) : (
      <TeamOwl n={person.n} uid={uid} />
    );

  const style = {
    "--s": SCALES[index],
    "--gap": slot.gap,
    "--row-gap": slot.rowGap,
    "--thread": slot.thread,
    "--tilt": `${tilt}deg`,
    "--y": `${slot.y.toFixed(2)}px`,
    "--row-y": `${slot.rowY.toFixed(2)}px`,
    "--tile": tileOf(person.n),
    "--i": index,
  } as CSSProperties;

  return (
    <li
      id={`badge-${person.n}`}
      className={`ly-slot${person.mentor ? " is-mentor" : ""}${up ? " is-up" : ""}${up || flipped ? " is-lit" : ""}`}
      style={style}
    >
      <div className="ly-place">
        <button
          type="button"
          className="ly-hit"
          aria-pressed={flipped}
          aria-label={`${person.name}, ${person.role}. Flip badge`}
          aria-describedby={bioId}
          onClick={() => setFlipped((f) => !f)}
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            box.current = e.currentTarget.getBoundingClientRect();
            setRaised(true);
            setFlipped(true);
            knock(e);
          }}
          onPointerMove={track}
          onPointerLeave={(e) => {
            px.set(0);
            py.set(0);
            setRaised(false);
            if (e.pointerType !== "mouse") return;
            setFlipped(false);
            knock(e);
          }}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setRaised(true)}
          onBlur={() => setRaised(false)}
        />
        <motion.div
          className="ly-hang"
          initial={{ opacity: 0, y: -34, rotate: tilt * 2.4 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ ...DROP, delay: index * 0.07 }}
          aria-hidden="true"
        >
          <motion.div className="ly-hang" style={{ rotate: swing }}>
            <div className="ly-hang ly-sway">
              <span className="ly-thread" />
              <motion.div className="ly-hang" style={{ rotate: lag }}>
                <motion.div
                  className="ly-hang"
                  initial={{ rotate: tilt }}
                  animate={{ rotate: up ? 0 : tilt, scale: up ? 1.03 : 1 }}
                  transition={DROP}
                >
                  <div className="ly-pass">
                    <span className="ly-aura" />
                    <motion.div className="ly-tilt" style={{ rotateX, rotateY }}>
                      <motion.div
                        className="ly-flipper"
                        initial={false}
                        animate={{ rotateY: flipped ? 180 : 0 }}
                        transition={FLIP}
                      >
                        <div className="ly-face ly-front">
                          <span className="ly-foil"><motion.i style={{ x: foilX, y: foilY }} /></span>
                          <div className="ly-meta">
                            <span>Profile · BoardPrep</span>
                            {person.mentor ? (
                              <span className="ly-meta-mentor"><i />Mentor</span>
                            ) : (
                              <span>#{num}</span>
                            )}
                          </div>
                          <div className="ly-portrait">{face("a")}</div>
                          <div className="ly-id">
                            <b>{person.name}</b>
                            <span>{person.role}</span>
                          </div>
                          <div className="ly-view">
                            <span>View profile</span>
                            <i><svg viewBox="0 0 16 16"><path d="M5 11l6-6M6 5h5v5" /></svg></i>
                          </div>
                        </div>

                        <div className="ly-face ly-back">
                          <span className="ly-foil"><motion.i style={{ x: foilBackX, y: foilY }} /></span>
                          <div className="ly-meta">
                            <span>{person.mentor ? "Profile / Mentor" : `Profile / ${num}`}</span>
                            <svg viewBox="0 0 16 16"><path d="M6 3L3 6l3 3M3 6h6.500a3.500 3.500 0 0 1 0 7H7" /></svg>
                          </div>
                          <div className="ly-back-head">
                            <span className="ly-avatar">{face("b")}</span>
                            <div>
                              <b>{person.name}</b>
                              <span>{person.role}</span>
                            </div>
                          </div>
                          <p className={`ly-bio${person.bio ? "" : " is-empty"}`} id={bioId}>
                            {person.bio ?? "Bio coming soon."}
                          </p>
                          <div className="ly-focus">
                            <small>Focus areas</small>
                            {person.tags.map((t) => <span key={t}>{t}</span>)}
                          </div>
                          <div className="ly-back-foot">
                            <span>BoardPrep Team</span>
                            <svg className="ly-qr" viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} shapeRendering="crispEdges">
                              <path fillRule="evenodd" d={qrPath(person.n)} />
                            </svg>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  </div>
                  <svg className="ly-clip" viewBox="0 0 18 16">
                    <path className="ly-clip-ring" d="M4.500 10V6.500a4.500 4.500 0 0 1 9 0V10" />
                    <rect className="ly-clip-bar" x="1" y="9.500" width="16" height="5.500" rx="1.800" />
                    <circle className="ly-clip-pin" cx="9" cy="7" r="1.300" />
                  </svg>
                </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
        <span className="ly-knot" aria-hidden="true" />
      </div>
    </li>
  );
}

export default memo(LanyardBadge);
