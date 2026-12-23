"use client";

import { useEffect, useState } from "react";
import FlowWaves from "@/components/FlowWaves";
import FloatingFormulas from "@/components/FloatingFormulas";

/* Moving background for the student pages, light theme only (the dark theme keeps its original look). */
export default function StudentBackdrop() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setLight(root.getAttribute("data-theme") === "light");
    read();
    const watch = new MutationObserver(read);
    watch.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => watch.disconnect();
  }, []);

  if (!light) return null;
  return (
    <>
      <FloatingFormulas />
      <FlowWaves />
    </>
  );
}
