"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/*
 * Public pages (sign-in, code entry, terms, privacy) stay light, whatever theme was chosen last, so nothing is hard
 * to read there. The landing page has its own light/dark button and keeps the saved choice. Inside the app the saved
 * choice applies as well. The first script in the page head does the same thing before the first paint; this keeps it
 * right when moving between pages without a reload.
 */
export const isPublicPath = (p: string) =>
  ["/login", "/verify-otp", "/terms", "/privacy"].some((x) => p === x || p.startsWith(`${x}/`));

export const isTeamPath = (p: string) => p === "/team" || p.startsWith("/team/");

export default function ThemeGate() {
  const path = usePathname() ?? "/";
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("boardprep.theme");
    } catch {
      /* no saved choice */
    }
    if (isTeamPath(path)) {
      document.documentElement.dataset.theme = saved === "light" ? "light" : "dark";
    } else {
      document.documentElement.dataset.theme = !isPublicPath(path) && saved === "dark" ? "dark" : "light";
    }
  }, [path]);
  return null;
}
