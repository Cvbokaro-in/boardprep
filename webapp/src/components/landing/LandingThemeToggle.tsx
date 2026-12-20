"use client";

import { useEffect, useRef, useState } from "react";
import { THEME_CHANGE_EVENT, THEME_STORAGE_KEY, applyTheme, resolveTheme } from "@/lib/theme";

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished?: Promise<void> } | undefined;
};

/*
 * The landing page's small round light/dark button, parked in the bottom-right corner.
 * The sun sits in dark mode (tap it to bring the light), the moon in light mode (tap it to dim the room).
 * Switching uses a circular View Transition growing out of the button when the browser supports it, with a
 * soft colour cross-fade as a fallback. The icon spins and the button squishes with a liquid blob so the tap
 * itself feels alive. Reduced motion just changes the theme.
 */
export default function LandingThemeToggle() {
  const [light, setLight] = useState<boolean | null>(null);
  const [switching, setSwitching] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => {
      const current = document.documentElement.dataset.theme;
      setLight((current === "dark" || current === "light" ? current : resolveTheme()) === "light");
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === THEME_STORAGE_KEY) sync();
    };
    sync();
    const watcher = new MutationObserver(sync);
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener(THEME_CHANGE_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      watcher.disconnect();
      document.removeEventListener(THEME_CHANGE_EVENT, sync);
      window.removeEventListener("storage", onStorage);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  // Only the pictures for the current theme are downloaded with the page. Fetch the other set once the page is settled, or the moment
  // someone reaches for the button, so switching never shows an empty frame.
  function warmOtherTheme(selector = "img.shot-dark, img.shot-light") {
    document.querySelectorAll<HTMLImageElement>(selector).forEach((img) => {
      img.loading = "eager";
    });
  }
  useEffect(() => {
    const id = window.setTimeout(() => warmOtherTheme(".arc-app-shot img"), 8000);
    return () => window.clearTimeout(id);
  }, []);

  function toggle() {
    const root = document.documentElement;
    const isLight = root.dataset.theme === "light";
    const next = isLight ? "dark" : "light";
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const rect = btn.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 44;
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight - 44;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--arc-vt-x", `${x}px`);
    root.style.setProperty("--arc-vt-y", `${y}px`);
    root.style.setProperty("--arc-vt-r", `${radius}px`);

    const apply = () => {
      applyTheme(next, { persist: true, broadcast: true });
    };

    if (!reduce) {
      setSwitching(false);
      // restart the icon/button animation even on rapid taps
      requestAnimationFrame(() => setSwitching(true));
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setSwitching(false), 700);
    }
    setLight(next === "light");

    const doc = document as ViewTransitionDocument;
    if (!reduce && typeof doc.startViewTransition === "function") {
      doc.startViewTransition(apply);
    } else if (!reduce) {
      root.classList.add("arc-theme-switching");
      apply();
      window.setTimeout(() => root.classList.remove("arc-theme-switching"), 700);
    } else {
      apply();
    }
  }

  const label = light === null ? "Toggle light and dark theme" : light ? "Switch to dark theme" : "Switch to light theme";

  return (
    <button
      ref={btn}
      type="button"
      className={`arc-theme-toggle${switching ? " is-switching" : ""}`}
      onClick={toggle}
      onPointerEnter={() => warmOtherTheme()}
      onPointerDown={() => warmOtherTheme()}
      onFocus={() => warmOtherTheme()}
      aria-label={label}
      title={label}
    >
      <span className="arc-theme-ico" aria-hidden="true">
        <svg className="ico-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <g className="ico-rays">
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </g>
        </svg>
        <svg className="ico-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
        </svg>
      </span>
    </button>
  );
}
