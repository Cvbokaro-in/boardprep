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
  ["/login", "/verify-otp", "/team", "/terms", "/privacy"].some((x) => p === x || p.startsWith(`${x}/`));

export default function ThemeGate() {
  const path = usePathname() ?? "/";
  useEffect(() => {
    let dark = false;
    try {
      dark = localStorage.getItem("boardprep.theme") === "dark";
    } catch {
      /* no saved choice */
    }
    document.documentElement.dataset.theme = !isPublicPath(path) && dark ? "dark" : "light";
  }, [path]);
  return null;
}
