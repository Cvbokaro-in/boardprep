import { WIRE_POINTS } from "@/components/landing/teamData";

/*
 * The physics behind the passes on /team. One loop moves every badge and both kinds of rope, writes straight to the page (no React
 * renders) and stops by itself as soon as everything hangs still.
 *
 * Each badge has two moving parts:
 *   the clip  a weight on an elastic thread: it stretches, bounces, and falls freely while the thread is slack
 *   the card  a pendulum hinged at the clip, thrown about by the clip's acceleration
 * The wire gives way where a thread pulls on it, as a taut string does: a straight-sided dip that also lowers the neighbours.
 * Distances are px, time is seconds, angles are radians (positive turns the bottom of the card to the left, as CSS does).
 */
const GRAVITY = 2400;
const THREAD_K = 180; // stiffness of the thread
const THREAD_REST = GRAVITY / THREAD_K; // how far the card's own weight stretches it
const THREAD_DAMPING = 7; // while taut
const AIR = 0.9;
const CARD_LENGTH = 190; // pendulum length of the card
const CARD_DAMPING = 2.1;
const HOLD_K = 1300;
const HOLD_DAMPING = 58;
const WIRE_K = 460;
const WIRE_DAMPING = 9;
const WIRE_GIVE = 0.0021;
const MAX_SPEED = 2600;
const MAX_ANGLE = 1.25;
const STEP = 1 / 240;

export type Parts = { place: HTMLElement; body: HTMLElement; thread: SVGPathElement };

type Body = Parts & {
  x: number; y: number; vx: number; vy: number; // clip, measured from the knot
  a: number; va: number; // card angle
  lean: number; // angle the pointer pushes it to
  dip: number; vdip: number; // how far this thread pulls the wire down
  length: number; // resting thread length
  home: number; // resting place along the row
  hold: { px: number; py: number; gx: number; gy: number } | null; // pointer, and the held spot on the card
};

export type Row = { members: number[]; t: number[]; wire: SVGPathElement | null };

const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
/** Shape of a taut string pushed down at `at`, read at `t` (0 to 1). */
const tent = (t: number, at: number) => (t < at ? t / at : (1 - t) / (1 - at));

export class LanyardPhysics {
  private bodies = new Map<number, Body>();
  private rows: Row[] = [];
  private frame = 0;
  private last = 0;
  private quiet = 0;
  private reach = 80;

  add(i: number, parts: Parts) {
    this.bodies.set(i, { ...parts, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, lean: 0, dip: 0, vdip: 0, length: 0, home: 0, hold: null });
    this.measure(i);
    return () => {
      this.bodies.delete(i);
    };
  }

  /** Which badges share a wire. Changes with the screen size, so everything returns to rest first. */
  layout(rows: Row[]) {
    this.rest();
    this.rows = rows;
    this.reach = window.innerWidth < 768 ? 60 : 85;
    for (const i of this.bodies.keys()) this.measure(i);
  }

  private measure(i: number) {
    const b = this.bodies.get(i);
    if (!b) return;
    b.length = b.body.offsetTop;
    b.y = b.length;
    b.home = b.place.parentElement?.offsetLeft ?? 0;
  }

  rest() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    for (const b of this.bodies.values()) {
      Object.assign(b, { x: 0, y: b.length, vx: 0, vy: 0, a: 0, va: 0, dip: 0, vdip: 0, hold: null });
      b.place.style.transform = "";
      b.body.style.transform = "";
      b.place.classList.remove("is-live");
    }
    for (const row of this.rows) row.wire?.setAttribute("d", WIRE_POINTS(() => 0));
  }

  /** A passing pointer brushes the card along with it. */
  knock(i: number, movement: number) {
    const b = this.bodies.get(i);
    if (!b || b.hold) return;
    b.va = clamp(b.va - movement * 0.06, 2.6);
    b.vx = clamp(b.vx + movement * 4, 170);
    this.wake();
  }

  lean(i: number, angle: number) {
    const b = this.bodies.get(i);
    if (!b) return;
    b.lean = angle;
    this.wake();
  }

  private local(b: Body, clientX: number, clientY: number) {
    const r = b.place.getBoundingClientRect();
    return { px: clientX - (r.left + r.width / 2), py: clientY - r.top };
  }

  grab(i: number, clientX: number, clientY: number) {
    const b = this.bodies.get(i);
    if (!b) return;
    const { px, py } = this.local(b, clientX, clientY);
    const dx = px - b.x;
    const dy = py - b.y;
    const cos = Math.cos(b.a);
    const sin = Math.sin(b.a);
    b.hold = { px, py, gx: dx * cos + dy * sin, gy: -dx * sin + dy * cos };
    this.wake();
  }

  move(i: number, clientX: number, clientY: number) {
    const b = this.bodies.get(i);
    if (b?.hold) Object.assign(b.hold, this.local(b, clientX, clientY));
  }

  release(i: number) {
    const b = this.bodies.get(i);
    if (b) b.hold = null;
    this.wake();
  }

  private wake() {
    this.quiet = 0;
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    let time = Math.min(0.05, (now - this.last) / 1000); // after a pause, carry on instead of catching up
    this.last = now;
    for (; time > 0; time -= STEP) this.step(Math.min(STEP, time));
    this.draw();

    let moving = false;
    for (const b of this.bodies.values()) {
      if (
        b.hold ||
        Math.abs(b.vx) + Math.abs(b.vy) > 2 ||
        Math.abs(b.x) + Math.abs(b.y - b.length) > 0.4 ||
        Math.abs(b.va) > 0.01 ||
        Math.abs(b.a - b.lean) > 0.004 ||
        Math.abs(b.vdip) > 1
      ) {
        moving = true;
        break;
      }
    }
    this.quiet = moving ? 0 : this.quiet + 1;
    if (this.quiet < 12) {
      this.frame = requestAnimationFrame(this.tick);
      return;
    }
    this.frame = 0;
    // Hanging straight again: hand over to plain CSS. A card still under the pointer keeps its lean.
    if ([...this.bodies.values()].every((b) => b.lean === 0)) this.rest();
  };

  private step(dt: number) {
    for (const row of this.rows) {
      row.members.forEach((i, at) => {
        const b = this.bodies.get(i);
        if (!b) return;
        let ax: number;
        let ay: number;
        const dist = Math.hypot(b.x, b.y) || 0.001;
        const stretch = Math.max(0, dist - (b.length - THREAD_REST));
        const pull = stretch * THREAD_K;

        if (b.hold) {
          // Keep the held spot under the pointer, with a rubber-band limit on how far the thread gives.
          const cos = Math.cos(b.a);
          const sin = Math.sin(b.a);
          let tx = b.hold.px - (b.hold.gx * cos - b.hold.gy * sin);
          let ty = b.hold.py - (b.hold.gx * sin + b.hold.gy * cos);
          const far = Math.hypot(tx, ty) || 0.001;
          if (far > b.length) {
            const eased = b.length + this.reach * Math.tanh((far - b.length) / (this.reach * 1.4));
            tx *= eased / far;
            ty *= eased / far;
          }
          ax = (tx - b.x) * HOLD_K - b.vx * HOLD_DAMPING;
          ay = (ty - b.y) * HOLD_K - b.vy * HOLD_DAMPING;
          // A pulled card lines up with its thread; a slack one just hangs.
          const tight = Math.min(1, stretch / 40);
          const along = -Math.atan2(b.x, Math.max(20, b.y)) * 0.85 * tight;
          b.va += ((along - b.a) * 90 - b.va * 11) * dt;
        } else {
          ax = -(b.x / dist) * pull - b.vx * AIR;
          ay = GRAVITY - (b.y / dist) * pull - b.vy * AIR;
          if (stretch > 0) {
            ax -= b.vx * THREAD_DAMPING * 0.35;
            ay -= b.vy * THREAD_DAMPING;
          }
          // Cards cannot pass through each other: a close neighbour is nudged aside.
          for (const next of [at - 1, at + 1]) {
            const o = this.bodies.get(row.members[next] ?? -1);
            if (!o) continue;
            const gap = o.home - b.home;
            const push = Math.abs(gap) * 0.72 - Math.abs(gap + o.x - b.x);
            if (push > 0) {
              ax -= Math.sign(gap) * push * 95;
              b.va += Math.sign(gap) * push * 0.05 * dt * 60;
            }
          }
          const kickX = clamp(ax, 7000);
          const kickY = clamp(ay, 2200);
          const swing = (kickX * Math.cos(b.a) * 0.55 - (GRAVITY - kickY * 0.4) * Math.sin(b.a - b.lean)) / CARD_LENGTH;
          b.va += (swing - b.va * CARD_DAMPING) * dt;
        }

        b.vx = clamp(b.vx + ax * dt, MAX_SPEED);
        b.vy = clamp(b.vy + ay * dt, MAX_SPEED);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.va = clamp(b.va, 14);
        b.a += b.va * dt;
        if (Math.abs(b.a) > MAX_ANGLE) {
          b.a = clamp(b.a, MAX_ANGLE);
          b.va *= -0.35;
        }

        const load = (b.y / dist) * pull - GRAVITY;
        const target = Math.max(-4, Math.min(34, load * WIRE_GIVE));
        b.vdip += ((target - b.dip) * WIRE_K - b.vdip * WIRE_DAMPING) * dt;
        b.dip += b.vdip * dt;
      });
    }
  }

  private draw() {
    for (const row of this.rows) {
      const sag = (t: number) =>
        row.members.reduce((sum, i, at) => sum + (this.bodies.get(i)?.dip ?? 0) * tent(t, row.t[at]), 0);
      row.wire?.setAttribute("d", WIRE_POINTS(sag));
      row.members.forEach((i, at) => {
        const b = this.bodies.get(i);
        if (!b) return;
        b.place.classList.add("is-live");
        b.place.style.transform = `translate3d(0,${sag(row.t[at]).toFixed(2)}px,0)`;
        b.body.style.transform = `translate3d(${b.x.toFixed(2)}px,${(b.y - b.length).toFixed(2)}px,0) rotate(${b.a.toFixed(4)}rad)`;
        // A slack thread droops into a curve, a taut one is straight.
        const slack = Math.max(0, b.length - Math.hypot(b.x, b.y));
        const bend = slack * 0.9;
        b.thread.setAttribute(
          "d",
          `M0 0Q${(b.x / 2 + (b.x >= 0 ? -bend : bend)).toFixed(1)} ${(b.y / 2 + bend * 0.7).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
        );
      });
    }
  }
}

