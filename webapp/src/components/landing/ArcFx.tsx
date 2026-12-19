"use client";

import { useEffect } from "react";
import { shouldSkipMotion } from "@/lib/lite";

const INTERACTIVE_CARD_SELECTOR = ".arc-card, .arc-steps3 li, .arc-school-card, .arc-chai, .arc-app";

/* Scroll reveals, floating nav edge, and compact pointer-tracked Arclight card spotlight.
   With reduced motion, touch-only devices, or lite mode everything stays calm and static. */
export default function ArcFx() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".arc");
    if (!root) return;
    const nav = root.querySelector<HTMLElement>(".arc-nav");
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        nav?.classList.toggle("scrolled", window.scrollY > 12);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-arc]"));
    let io: IntersectionObserver | null = null;
    if (shouldSkipMotion() || typeof IntersectionObserver === "undefined") {
      items.forEach((el) => el.classList.add("in"));
    } else {
      root.classList.add("fx");
      io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("in");
              io?.unobserve(e.target);
            }
          }),
        { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
      );
      items.forEach((el) => io?.observe(el));
    }

    // Compact Arclight pointer-tracked sheen for interactive cards (desktop hover only, rAF-throttled)
    const canHover = typeof window.matchMedia === "function" && window.matchMedia("(hover: hover)").matches;
    let hoverRaf = 0;
    let pendingTarget: HTMLElement | null = null;
    let pendingClientX = 0;
    let pendingClientY = 0;

    const flushHover = () => {
      hoverRaf = 0;
      const el = pendingTarget;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      el.style.setProperty("--arc-hx", `${(pendingClientX - rect.left).toFixed(1)}px`);
      el.style.setProperty("--arc-hy", `${(pendingClientY - rect.top).toFixed(1)}px`);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(INTERACTIVE_CARD_SELECTOR);
      if (!target) return;
      pendingTarget = target;
      pendingClientX = e.clientX;
      pendingClientY = e.clientY;
      if (!hoverRaf) {
        hoverRaf = window.requestAnimationFrame(flushHover);
      }
    };

    if (canHover && !shouldSkipMotion()) {
      root.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      if (hoverRaf) window.cancelAnimationFrame(hoverRaf);
      window.removeEventListener("scroll", onScroll);
      root.removeEventListener("pointermove", onPointerMove);
      io?.disconnect();
      root.classList.remove("fx");
    };
  }, []);
  return null;
}
