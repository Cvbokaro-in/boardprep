"use client";

import { useEffect } from "react";

/*
 * A light deterrent, not real protection: it turns off right-click and the usual shortcuts for developer tools and
 * "view source" (F12, Ctrl/Cmd + Shift + I, J, C, K, Ctrl + U, Cmd + Option + I, J, C, U). Anyone can still open the tools from the
 * browser's own menu or read the page another way, because the browser has to receive the page to show it. Real secrets
 * belong on the server, never in the page.
 *
 * Off on localhost (so development is not in the way) and when NEXT_PUBLIC_ALLOW_INSPECT=1 is set at build time.
 * Typing fields keep their right-click menu so paste still works.
 */
const isEditable = (el: EventTarget | null) => {
  const node = el as HTMLElement | null;
  if (!node || !node.closest) return false;
  return Boolean(node.closest("input, textarea, select, [contenteditable='true']"));
};

export default function InspectLock() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ALLOW_INSPECT === "1") return;
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost")) return;

    const onMenu = (e: MouseEvent) => {
      if (!isEditable(e.target)) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const cmdOrCtrl = e.ctrlKey || e.metaKey;
      const blocked =
        e.key === "F12" ||
        (cmdOrCtrl && e.shiftKey && ["i", "j", "c", "k"].includes(k)) ||
        (e.ctrlKey && !e.shiftKey && k === "u") ||
        (e.metaKey && e.altKey && ["i", "j", "c", "u"].includes(k));
      if (blocked) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("contextmenu", onMenu);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("contextmenu", onMenu);
      document.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return null;
}
