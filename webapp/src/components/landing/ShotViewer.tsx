"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import "@/styles/shot-viewer.css";
import Icon from "@/components/Icon";
import { shouldSkipMotion } from "@/lib/lite";

/*
 * Full-screen preview for the landing page pictures. Any <button data-shot="Title"> on the page opens it. The picture shown is the
 * one visible in that button (right theme, phone or desktop version), at its original size from data-full.
 * Click or tap to zoom, scroll or pinch to zoom, drag to move around, arrows or a swipe for the next picture.
 * It is a native modal <dialog>, so Escape, the Android back gesture, focus trapping and focus return come from the browser.
 */
type Shot = { title: string; src: string; thumb: string; alt: string; w: number; h: number };
type Point = { x: number; y: number };

const MAX_ZOOM = 5;
const TAP_ZOOM = 2.5;
const DRAG_PX = 8;
const SWIPE_PX = 50;

function readShots(buttons: HTMLElement[]): Shot[] {
  return buttons.flatMap((button) => {
    const img = Array.from(button.querySelectorAll("img")).find((el) => el.getClientRects().length > 0);
    if (!img?.dataset.full) return [];
    return {
      title: button.dataset.shot ?? "",
      src: img.dataset.full,
      thumb: img.currentSrc,
      alt: img.alt,
      w: Number(img.getAttribute("width")),
      h: Number(img.getAttribute("height")),
    };
  });
}

export default function ShotViewer() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const view = useRef({ s: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, Point>());
  const press = useRef({ x: 0, y: 0, moved: false, onPicture: false });

  const shot = shots[index];
  const open = shots.length > 0;

  /* Moves the picture, never letting it be dragged out of sight. */
  const place = useCallback((s: number, x: number, y: number, smooth = false) => {
    const img = picture.current;
    const box = stage.current;
    if (!img || !box) return;
    const scale = Math.min(MAX_ZOOM, Math.max(1, s));
    const roomX = Math.max(0, (img.offsetWidth * scale - box.clientWidth) / 2);
    const roomY = Math.max(0, (img.offsetHeight * scale - box.clientHeight) / 2);
    const next = { s: scale, x: Math.min(roomX, Math.max(-roomX, x)), y: Math.min(roomY, Math.max(-roomY, y)) };
    view.current = next;
    img.style.transition = smooth && !shouldSkipMotion() ? "transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)" : "none";
    img.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.s})`;
    setZoom(scale);
  }, []);

  /* Zooms while keeping the spot under the pointer where it is. Without a spot, zooms on the middle. */
  const zoomTo = useCallback(
    (s: number, at?: Point, smooth = false) => {
      const box = stage.current?.getBoundingClientRect();
      if (!box) return;
      const v = view.current;
      const scale = Math.min(MAX_ZOOM, Math.max(1, s));
      const dx = at ? at.x - box.left - box.width / 2 : 0;
      const dy = at ? at.y - box.top - box.height / 2 : 0;
      const k = scale / v.s;
      place(scale, dx - (dx - v.x) * k, dy - (dy - v.y) * k, smooth);
    },
    [place],
  );

  const step = useCallback(
    (by: number) => {
      view.current = { s: 1, x: 0, y: 0 };
      setZoom(1);
      setIndex((i) => (i + by + shots.length) % shots.length);
    },
    [shots.length],
  );

  useEffect(() => {
    const onClick = (e: globalThis.MouseEvent) => {
      const button = (e.target as Element | null)?.closest<HTMLElement>("[data-shot]");
      if (!button) return;
      const buttons = Array.from(document.querySelectorAll<HTMLElement>("[data-shot]"));
      view.current = { s: 1, x: 0, y: 0 };
      setZoom(1);
      setIndex(Math.max(0, buttons.indexOf(button)));
      setShots(readShots(buttons));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const el = dialog.current;
    const box = stage.current;
    if (!open || !el || !box) return;
    const held = pointers.current;
    const root = document.documentElement;
    const before = { overflow: root.style.overflow, padding: document.body.style.paddingRight };
    const scrollbar = window.innerWidth - root.clientWidth;
    el.showModal();
    root.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    // React's wheel handler cannot stop the browser's own page zoom, so this one is attached by hand.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const lines = e.deltaMode === 1 ? 16 : 1;
      const delta = Math.max(-60, Math.min(60, e.deltaY * lines));
      zoomTo(view.current.s * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.004)), { x: e.clientX, y: e.clientY });
    };
    const onResize = () => place(1, 0, 0);
    box.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize);
    return () => {
      box.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      held.clear();
      root.style.overflow = before.overflow;
      document.body.style.paddingRight = before.padding;
    };
  }, [open, place, zoomTo]);

  if (!shot) return null;

  const close = () => dialog.current?.close();

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (pointers.current.size === 0) {
      press.current = { x: e.clientX, y: e.clientY, moved: false, onPicture: e.target === picture.current };
    } else {
      press.current.moved = true; // two fingers are a pinch, never a tap
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = Array.from(pointers.current).find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, now);
    const p = press.current;
    if (!p.moved && Math.hypot(now.x - p.x, now.y - p.y) > DRAG_PX) p.moved = true;
    const v = view.current;
    if (other) {
      const was = Math.hypot(last.x - other.x, last.y - other.y);
      const is = Math.hypot(now.x - other.x, now.y - other.y);
      if (was > 0) zoomTo(v.s * (is / was), { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 });
    } else if (p.moved && v.s > 1) {
      place(v.s, v.x + now.x - last.x, v.y + now.y - last.y);
    }
  };

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const wasPinch = pointers.current.size > 1;
    if (!pointers.current.delete(e.pointerId)) return;
    if (wasPinch) {
      press.current.x = NaN; // the finger left over from a pinch must not count as a swipe
      return;
    }
    const dx = e.clientX - press.current.x;
    const dy = e.clientY - press.current.y;
    const swipe = e.type === "pointerup" && e.pointerType !== "mouse" && view.current.s === 1;
    if (swipe && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  };

  const onStageClick = (e: MouseEvent) => {
    if (press.current.moved) return;
    if (!press.current.onPicture) close();
    else if (view.current.s > 1) zoomTo(1, undefined, true);
    else zoomTo(TAP_ZOOM, { x: e.clientX, y: e.clientY }, true);
  };

  return (
    <dialog
      ref={dialog}
      className="shotv"
      aria-label={`Picture preview: ${shot.title}`}
      onClose={() => setShots([])}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
        else if (e.key === "+" || e.key === "=") zoomTo(view.current.s * 1.5, undefined, true);
        else if (e.key === "-") zoomTo(view.current.s / 1.5, undefined, true);
        else if (e.key === "0") zoomTo(1, undefined, true);
        else return;
        e.preventDefault();
      }}
    >
      <div className="shotv-bar">
        <p className="shotv-title" aria-live="polite">
          <b>{shot.title}</b>
          <span>{index + 1} of {shots.length}</span>
        </p>
        <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => zoomTo(view.current.s / 1.5, undefined, true)}>
          <Icon name="minus" />
        </button>
        <button type="button" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => zoomTo(view.current.s * 1.5, undefined, true)}>
          <Icon name="plus" />
        </button>
        <button type="button" aria-label="Close preview" onClick={close} autoFocus>
          <Icon name="close" />
        </button>
      </div>

      <div
        ref={stage}
        className={`shotv-stage${zoom > 1 ? " is-zoomed" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClick={onStageClick}
      >
        {/* The original file, not a resized copy, so it stays sharp when zoomed. The page's own copy fills in while it loads. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={shot.src}
          ref={picture}
          src={shot.src}
          alt={shot.alt}
          width={shot.w}
          height={shot.h}
          draggable={false}
          style={{ "--w": `${shot.w}px`, "--ratio": shot.w / shot.h, backgroundImage: shot.thumb ? `url("${shot.thumb}")` : undefined } as CSSProperties}
          onLoad={(e) => {
            e.currentTarget.style.backgroundImage = "none";
          }}
        />
      </div>

      <button type="button" className="shotv-step is-prev" aria-label="Previous picture" onClick={() => step(-1)}>
        <Icon name="chevron" size={26} />
      </button>
      <button type="button" className="shotv-step is-next" aria-label="Next picture" onClick={() => step(1)}>
        <Icon name="chevron" size={26} />
      </button>
    </dialog>
  );
}
