"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isLite, shouldSkipMotion } from "@/lib/lite";

// GSAP and decorative SVG doodles load client-side after initial hydration.
const FxLayer = dynamic(() => import("@/components/FxLayer"), { ssr: false });
const BgDoodles = dynamic(() => import("@/components/BgDoodles"), { ssr: false });

export function LazyBgDoodles() {
  const path = usePathname() ?? "/";
  const [show, setShow] = useState(false);
  useEffect(() => {
    /* the landing page paints its own opaque ground; its hidden doodles never need downloading */
    if (!isLite() && path !== "/") setShow(true);
  }, [path]);
  return show ? <BgDoodles /> : null;
}

export default function FxLoader() {
  const path = usePathname() ?? "/";
  const [go, setGo] = useState(false);
  useEffect(() => {
    /* the landing page runs its own lightweight scroll reveals (ArcFx) instead of GSAP */
    if (path === "/" || shouldSkipMotion()) return;
    const idle = (
      window as unknown as {
        requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      }
    ).requestIdleCallback;
    const id = idle
      ? idle(() => setGo(true), { timeout: 1500 })
      : window.setTimeout(() => setGo(true), 400);
    return () => {
      if (!idle) clearTimeout(id);
    };
  }, [path]);
  return go ? <FxLayer /> : null;
}
