"use client";

import { useSyncExternalStore } from "react";
import { switchTheme } from "@/lib/themeSwitch";

function watch(changed: () => void) {
  const watcher = new MutationObserver(changed);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
}
const isLight = () => document.documentElement.dataset.theme === "light";

/* The light/dark button in the signed-in header. */
export default function ThemeButton() {
  const light = useSyncExternalStore(watch, isLight, () => false);
  const label = light ? "Switch to dark theme" : "Switch to light theme";
  return (
    <button
      type="button"
      className="theme-btn"
      aria-label={label}
      title={label}
      onClick={(e) => switchTheme(light ? "dark" : "light", e.currentTarget)}
    >
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {light ? (
          <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.300 17.700l-1.400 1.400M19.100 4.900l-1.400 1.400" />
          </>
        )}
      </svg>
    </button>
  );
}
