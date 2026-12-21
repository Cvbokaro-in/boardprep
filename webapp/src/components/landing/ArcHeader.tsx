"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import Logo from "@/components/Logo";
import { savedHome } from "@/lib/savedHome";

const SECTIONS = [
  { id: "features", label: "Features" },
  { id: "how", label: "How it works" },
  { id: "school", label: "Our school" },
];

const never = () => () => undefined;

/* The floating navigation of the landing and team pages. On a phone only the logo, "Meet the team" and "Log in" are shown. */
export default function ArcHeader({ page = "home" }: { page?: "home" | "team" }) {
  const nav = useRef<HTMLElement>(null);
  const home = useSyncExternalStore(never, savedHome, () => null);
  const onHome = page === "home";

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        nav.current?.classList.toggle("scrolled", window.scrollY > 12);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header className="arc-nav-wrap">
      <nav ref={nav} className="arc-nav" aria-label="Main">
        <Link href="/" className="arc-brand" aria-label="BoardPrep home">
          <Logo words={false} />
          <b>BoardPrep</b>
        </Link>
        <ul className="arc-links">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <Link href={onHome ? `#${s.id}` : `/#${s.id}`}>{s.label}</Link>
            </li>
          ))}
        </ul>
        <Link href="/team" className={`arc-meet${onHome ? "" : " is-active"}`} aria-current={onHome ? undefined : "page"}>
          Meet the team
        </Link>
        <Link href={home ?? "/login"} className="arc-pill">{home ? "Dashboard" : "Log in"}</Link>
      </nav>
    </header>
  );
}
