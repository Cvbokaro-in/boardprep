"use client";

import { useEffect, useState } from "react";
import SquishSwitch from "@/components/reactbits/SquishSwitch/SquishSwitch";
import { isLite, saveLite } from "@/lib/lite";

/* Lite mode on or off. By default it is chosen for the device (see lib/lite.ts). */
export default function LiteToggle() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(isLite()), []);

  function change(next: boolean) {
    setOn(next);
    saveLite(next);
  }
  return (
    <div className="row-between">
      <div>
        <strong style={{ color: "var(--ink)" }}>Lite mode</strong>
        <p className="muted" style={{ margin: 0 }}>Faster on older phones and computers. Turns off heavy effects.</p>
      </div>
      <SquishSwitch checked={on} onChange={change} ariaLabel="Lite mode" trackColor="color-mix(in srgb, var(--ink) 24%, transparent)" trackOnColor="var(--yellow)" thumbColor="var(--cream)" thumbOnColor="var(--navy-deep)" width={52} height={30} />
    </div>
  );
}
