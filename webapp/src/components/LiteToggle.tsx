"use client";

import { useEffect, useRef, useState } from "react";
import SquishSwitch from "@/components/reactbits/SquishSwitch/SquishSwitch";
import { isLite, LITE_KEY } from "@/lib/lite";

/* Lite mode on or off. By default it is chosen for the device (see lib/lite.ts). Changing it reloads the page so every effect restarts cleanly. */
export default function LiteToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(isLite()), []);

  // Opened from the account menu: the dashboard grows as its data arrives, so stay on the switch until the person moves.
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = row.current?.closest("main");
    if (!page || location.hash !== "#lite-mode") return;
    const watch = new ResizeObserver(() => row.current?.scrollIntoView({ block: "center" }));
    watch.observe(page);
    const stop = () => watch.disconnect();
    const moves = ["wheel", "touchstart", "pointerdown", "keydown"];
    moves.forEach((name) => window.addEventListener(name, stop, { once: true, passive: true }));
    return () => {
      stop();
      moves.forEach((name) => window.removeEventListener(name, stop));
    };
  }, []);

  function change(next: boolean) {
    setOn(next);
    try {
      localStorage.setItem(LITE_KEY, next ? "1" : "0");
    } catch {
      /* the choice just is not remembered */
    }
    location.reload();
  }
  return (
    <div className="row-between" ref={row}>
      <div>
        <strong style={{ color: "var(--ink)" }}>Lite mode</strong>
        <p className="muted" style={{ margin: 0 }}>Faster on older phones and computers. Turns off heavy effects.</p>
      </div>
      <SquishSwitch checked={on} onChange={change} ariaLabel="Lite mode" trackColor="color-mix(in srgb, var(--ink) 24%, transparent)" trackOnColor="var(--yellow)" thumbColor="var(--cream)" thumbOnColor="var(--navy-deep)" width={52} height={30} />
    </div>
  );
}
