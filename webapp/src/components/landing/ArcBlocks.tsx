"use client";

import { useEffect, useRef } from "react";
import { shouldSkipMotion } from "@/lib/lite";

/*
 * The hero's big reactive light field, inspired by the Arclight template. Moving a mouse over the hero sends a
 * wide, soft warm halo drifting after the pointer while the grid tiles around it light up and fade into a short
 * trail. It is built to stay light: the canvas backing store is created lazily on the first mouse move and capped
 * at 1.5x pixel density, and each frame only clears and redraws the small box of tiles that are actually lit.
 * The idle page paints nothing, and touch, lite mode and reduced motion keep the plain hero.
 */
const CELL = 28;
const REACH = 235; // px radius of lit tiles around the pointer
const MAX_DPR = 1.5;

type Cell = { c: number; r: number; v: number; seed: number };

const hash = (c: number, r: number) => {
  const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export default function ArcBlocks() {
  const fieldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const field = fieldRef.current;
    const canvas = canvasRef.current;
    const hero = field?.closest<HTMLElement>(".arc-hero");
    if (!field || !canvas || !hero || shouldSkipMotion()) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const cells = new Map<string, Cell>();
    let dpr = 1;
    let cssW = 0;
    let cssH = 0;
    let raf = 0;
    let lastT = 0;
    let dirty: { x0: number; y0: number; x1: number; y1: number } | null = null;
    let px = 0;
    let py = 0;
    let inside = false;
    let measured = false;
    let pendingX = 0;
    let pendingY = 0;
    let pointerDirty = false;
    let painted = false;

    const fit = () => {
      const rect = field.getBoundingClientRect();
      const nw = Math.round(rect.width);
      const nh = Math.round(rect.height);
      if (!nw || !nh) return;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const pw = Math.round(nw * dpr);
      const ph = Math.round(nh * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cells.clear();
        dirty = null;
        canvas.style.width = `${nw}px`;
        canvas.style.height = `${nh}px`;
      }
      cssW = nw;
      cssH = nh;
      measured = true;
    };

    const stamp = (x: number, y: number) => {
      const c0 = Math.max(0, Math.floor((x - REACH) / CELL));
      const c1 = Math.min(Math.ceil(cssW / CELL), Math.floor((x + REACH) / CELL));
      const r0 = Math.max(0, Math.floor((y - REACH) / CELL));
      const r1 = Math.min(Math.ceil(cssH / CELL), Math.floor((y + REACH) / CELL));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const dx = c * CELL + CELL / 2 - x;
          const dy = r * CELL + CELL / 2 - y;
          const d = Math.hypot(dx, dy);
          if (d >= REACH) continue;
          const f = 1 - d / REACH;
          const v = Math.pow(f * f * (3 - 2 * f), 1.3);
          if (v < 0.03) continue;
          const key = `${c},${r}`;
          const old = cells.get(key);
          if (old) old.v = Math.max(old.v, v);
          else cells.set(key, { c, r, v, seed: hash(c, r) });
        }
      }
    };

    const draw = (t: number) => {
      raf = 0;
      if (!measured) return;
      const dt = Math.min(50, lastT ? t - lastT : 16.7);
      lastT = t;
      const decay = Math.exp(-dt / 320);
      const light = document.documentElement.dataset.theme === "light";

      if (dirty) {
        ctx.clearRect(dirty.x0, dirty.y0, dirty.x1 - dirty.x0, dirty.y1 - dirty.y0);
        dirty = null;
      }

      /* move the soft halo and light tiles on the same frame as the pointer, instead of writing styles per event */
      const moved = pointerDirty;
      pointerDirty = false;
      if (inside && moved) {
        px = pendingX;
        py = pendingY;
        field.style.setProperty("--arc-mx", `${px.toFixed(1)}px`);
        field.style.setProperty("--arc-my", `${py.toFixed(1)}px`);
      }
      if (inside !== painted) {
        field.classList.toggle("is-active", inside);
        painted = inside;
      }
      if (inside && moved) stamp(px, py);

      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;

      for (const [key, cell] of cells) {
        cell.v *= decay;
        if (cell.v < 0.035) {
          cells.delete(key);
          continue;
        }
        const shimmer = 0.82 + 0.18 * Math.sin(t * 0.011 + cell.seed * 43);
        const alpha = Math.min(0.58, cell.v * 0.46 * shimmer);
        const x = cell.c * CELL + 1;
        const y = cell.r * CELL + 1;
        ctx.fillStyle = `rgba(${light ? "241, 96, 31" : "255, 125, 66"}, ${alpha.toFixed(3)})`;
        ctx.fillRect(x, y, CELL - 2, CELL - 2);
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x + CELL - 2 > x1) x1 = x + CELL - 2;
        if (y + CELL - 2 > y1) y1 = y + CELL - 2;
      }

      if (x0 < x1 && y0 < y1) {
        dirty = { x0: x0 - 1, y0: y0 - 1, x1: x1 + 1, y1: y1 + 1 };
      }

      /* rest when the pointer stops: the halo stays put and the tiles finish fading, then no more frames run */
      if (cells.size || pointerDirty) {
        raf = requestAnimationFrame(draw);
      } else {
        lastT = 0;
      }
    };

    const wake = () => {
      if (!raf) {
        lastT = 0;
        raf = requestAnimationFrame(draw);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!measured) fit();
      if (!measured) return;
      const rect = field.getBoundingClientRect();
      pendingX = e.clientX - rect.left;
      pendingY = e.clientY - rect.top;
      const nowInside = pendingX >= 0 && pendingX <= cssW && pendingY >= 0 && pendingY <= cssH;
      if (nowInside) {
        inside = true;
        pointerDirty = true;
        wake();
      } else if (inside) {
        inside = false;
        pointerDirty = false;
        field.classList.remove("is-active");
        painted = false;
        if (cells.size) wake();
      }
    };

    const onLeave = () => {
      inside = false;
      pointerDirty = false;
      field.classList.remove("is-active");
      painted = false;
      if (cells.size) wake();
      else if (dirty) {
        raf = 0;
        ctx.clearRect(dirty.x0, dirty.y0, dirty.x1 - dirty.x0, dirty.y1 - dirty.y0);
        dirty = null;
        lastT = 0;
      }
    };

    /* Resizing only matters once the field has been touched; an untouched hero keeps the bare canvas. */
    let ro = 0;
    const onResize = () => {
      if (!measured) return;
      cancelAnimationFrame(ro);
      ro = requestAnimationFrame(() => {
        fit();
        wake();
      });
    };

    hero.addEventListener("pointermove", onMove, { passive: true });
    hero.addEventListener("pointerleave", onLeave, { passive: true });
    hero.addEventListener("pointercancel", onLeave, { passive: true });
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(ro);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      hero.removeEventListener("pointercancel", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={fieldRef} className="arc-field" aria-hidden="true">
      <span className="arc-aura arc-aura-wide" />
      <span className="arc-aura arc-aura-core" />
      <canvas ref={canvasRef} className="arc-blocks" />
    </div>
  );
}
