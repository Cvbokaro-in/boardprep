"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import {
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  applyTheme,
  getSavedTheme,
  resolveTheme,
} from "@/lib/theme";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/*
 * Keeps document.documentElement.dataset.theme and colorScheme unified across every route
 * (landing, login, verify-otp, team, and signed-in panels): saved preference first, OS/system
 * prefers-color-scheme fallback when none is stored.
 */
export default function ThemeGate() {
  const path = usePathname() ?? "/";

  useIsomorphicLayoutEffect(() => {
    applyTheme(resolveTheme());
  }, [path]);

  useEffect(() => {
    const syncFromSource = () => {
      applyTheme(resolveTheme());
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === THEME_STORAGE_KEY) {
        syncFromSource();
      }
    };

    const mql = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

    const onSystemChange = () => {
      // Only track OS theme live when the user has not explicitly saved a preference.
      if (getSavedTheme() === null) {
        syncFromSource();
      }
    };

    window.addEventListener("storage", onStorage);
    document.addEventListener(THEME_CHANGE_EVENT, syncFromSource);
    mql?.addEventListener("change", onSystemChange);

    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener(THEME_CHANGE_EVENT, syncFromSource);
      mql?.removeEventListener("change", onSystemChange);
    };
  }, []);

  return null;
}
