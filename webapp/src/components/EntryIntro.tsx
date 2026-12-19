"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import LoaderStage from "@/components/LoaderStage";

const KEY = "boardprep.entry";
const SHOW_MS = 2100; // matches the bar's fill time in panel-loader.css
const FADE_MS = 320;

/*
 * The opening screen, shown once per browser session, in the visitor's theme. It is plain HTML and CSS, so it paints with the page
 * and downloads nothing extra. It is left out for people who ask for less motion, in lite mode, and on the offline page. A small
 * script in app/layout.tsx marks those cases before the page paints (data-entry-seen), and a CSS timer in intro-video.css
 * removes it even if scripts never run.
 */
export default function EntryIntro() {
  const [open, setOpen] = useState(true);
  const [closing, setClosing] = useState(false);
  const done = useRef(false);

  const close = useCallback(() => {
    if (done.current) return;
    done.current = true;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setClosing(true);
    window.setTimeout(() => setOpen(false), FADE_MS);
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.entrySeen) {
      done.current = true;
      setOpen(false);
      return;
    }
    /* The screen has been up since first paint, so count from then, but let it be seen for a moment on slow loads. */
    const wait = Math.max(500, SHOW_MS - performance.now());
    const timer = window.setTimeout(close, wait);
    return () => window.clearTimeout(timer);
  }, [close]);

  if (!open) return null;
  return (
    <div className={`entry-intro bp-loader${closing ? " is-closing" : ""}`} aria-hidden="true">
      <LoaderStage />
    </div>
  );
}
