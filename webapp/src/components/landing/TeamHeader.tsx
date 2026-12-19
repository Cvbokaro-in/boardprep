"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import Logo from "@/components/Logo";

/* Floating pill dark glass navbar matching ArcHeader on the landing page, with root-relative section links. */
export default function TeamHeader() {
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        nav.classList.toggle("scrolled", window.scrollY > 12);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header className="arc-nav-wrap">
      <nav ref={navRef} className="arc-nav" aria-label="Main">
        <Link href="/" className="arc-brand" aria-label="BoardPrep home">
          <Logo words={false} />
          <b>BoardPrep</b>
        </Link>
        <ul className="arc-links">
          <li><Link href="/#features">Features</Link></li>
          <li><Link href="/#how">How it works</Link></li>
          <li><Link href="/#school">Our school</Link></li>
        </ul>
        <Link href="/team" className="arc-meet is-active" aria-current="page">
          Meet the team
        </Link>
        <Link href="/login" className="arc-pill">Log in</Link>
      </nav>
    </header>
  );
}
