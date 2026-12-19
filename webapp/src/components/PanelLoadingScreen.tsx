"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import Logo from "@/components/Logo";
import { apiCall } from "@/lib/apiAuth";
import { getSession } from "@/lib/auth";
import { loadAllAnnouncements, loadStudentAnnouncements } from "@/lib/announcements";
import { loadAllDoubts } from "@/lib/doubts";
import { fetchMocks, fetchResults } from "@/lib/mocks";
import { loadStudentSection } from "@/lib/profile";
import { loadStudentQotd, loadTeacherQotd } from "@/lib/qotd";

type PanelLoadingScreenProps = {
  panel: "student" | "teacher" | "admin";
  pathname: string;
  ready?: boolean;
};

export const POST_LOGIN_LOADER_KEY = "showPostLoginLoader";

const MINIMUM_DISPLAY_MS = 2000;
const MAXIMUM_DISPLAY_MS = 3000;
const EXIT_FADE_MS = 220;

const PANEL_PREFETCH_ROUTES: Record<PanelLoadingScreenProps["panel"], string[]> = {
  student: [
    "/student/dashboard",
    "/student/pyqs",
    "/student/mock-tests",
    "/student/revision",
    "/student/results",
    "/student/announcements",
    "/student/doubts",
    "/student/books",
    "/student/ai-chat",
  ],
  teacher: [
    "/proffesor/dashboard",
    "/proffesor/mock",
    "/proffesor/revision",
    "/proffesor/doubts",
    "/proffesor/announcements",
    "/proffesor/reports",
    "/proffesor/qotd",
    "/proffesor/students",
    "/proffesor/ai-chat",
  ],
  admin: [
    "/CVBKadmin",
    "/CVBKadmin/users",
    "/CVBKadmin/announcements",
    "/CVBKadmin/doubts",
    "/CVBKadmin/curriculum",
    "/CVBKadmin/storage",
  ],
};

function readStoredClassLevel(): 10 | 12 {
  try {
    return localStorage.getItem("boardprep.class") === "12" ? 12 : 10;
  } catch {
    return 10;
  }
}

function hasPostLoginFlag(): boolean {
  try {
    return sessionStorage.getItem(POST_LOGIN_LOADER_KEY) === "true";
  } catch {
    return false;
  }
}

function clearPostLoginFlag() {
  try {
    sessionStorage.removeItem(POST_LOGIN_LOADER_KEY);
  } catch {
    // Ignore storage access errors in privacy modes.
  }
}

function preloadPanelAssets(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const srcs = ["/logo-owl-anim.webp", "/logo-owl.webp"];
  return Promise.allSettled(
    srcs.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = src;
        })
    )
  ).then(() => undefined);
}

function preloadPanelData(panel: PanelLoadingScreenProps["panel"]): Promise<unknown>[] {
  const session = getSession();
  const warmHealth = fetch("/api/health", { credentials: "same-origin", cache: "no-store" }).catch(
    () => undefined
  );

  if (!session) return [warmHealth];

  if (panel === "student") {
    const classLevel = readStoredClassLevel();
    return [
      warmHealth,
      loadStudentAnnouncements(classLevel),
      loadStudentQotd(classLevel),
      loadStudentSection(session.userId),
      fetchMocks({ classLevel }),
      fetchResults(),
      apiCall("/api/leaderboard", undefined, { ttlMs: 60 * 1000 }),
    ];
  }

  if (panel === "teacher") {
    return [
      warmHealth,
      loadAllAnnouncements(),
      loadTeacherQotd(),
      fetchMocks(),
      loadAllDoubts(),
      apiCall("/api/teacher/overview", undefined, { ttlMs: 60 * 1000 }),
    ];
  }

  return [
    warmHealth,
    loadAllAnnouncements(),
    apiCall("/api/admin/dashboard", undefined, { ttlMs: 60 * 1000 }),
  ];
}

/**
 * Post-login loading screen ONLY.
 * Checks the one-time `sessionStorage.getItem("showPostLoginLoader")` flag on dashboard mount:
 * - Present: shows a theme-aware full-screen portal overlay (dark = #000000, light = #ffffff)
 *   for min 2000ms / max 3000ms while preloading initial dashboard data into local cache, then
 *   clears the flag and fades out smoothly.
 * - Absent: returns `null` immediately on refreshes, direct visits, route changes, and tab switches.
 */
export default function PanelLoadingScreen({ panel, pathname, ready = true }: PanelLoadingScreenProps) {
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(0);

  const readyRef = useRef(ready);
  readyRef.current = ready;

  const checkedRef = useRef(false);
  const startedAtRef = useRef(0);
  const preloadedRef = useRef(false);
  const finishedRef = useRef(false);
  const previousOverflow = useRef("");
  const scrollLocked = useRef(false);

  const lockScroll = () => {
    if (scrollLocked.current || typeof document === "undefined") return;
    previousOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    scrollLocked.current = true;
  };

  const unlockScroll = () => {
    if (!scrollLocked.current || typeof document === "undefined") return;
    document.body.style.overflow = previousOverflow.current;
    scrollLocked.current = false;
  };

  // Mount-only check for the one-time post-login flag.
  useEffect(() => {
    setMounted(true);
    if (!checkedRef.current) {
      checkedRef.current = true;
      if (hasPostLoginFlag()) {
        startedAtRef.current = performance.now();
        finishedRef.current = false;
        preloadedRef.current = false;
        setExiting(false);
        setProgress(0);
        setActive(true);
      }
    }
    return () => {
      unlockScroll();
    };
  }, []);

  // Run progress animation (0% -> 100%), preload dashboard data, enforce min 2s / max 3s,
  // remove the one-time flag, and fade out smoothly.
  useEffect(() => {
    if (!mounted || !active) return;

    lockScroll();

    let cancelled = false;
    let frame = 0;
    let completionTimer = 0;
    let hardTimer = 0;
    let exitTimer = 0;

    if (startedAtRef.current <= 0) {
      startedAtRef.current = performance.now();
    }
    const startedAt = startedAtRef.current;

    const triggerExit = (force = false) => {
      if (cancelled || finishedRef.current) return;
      if (!force && !readyRef.current) {
        setProgress(98);
        return;
      }
      finishedRef.current = true;
      clearPostLoginFlag();
      setProgress(100);
      setExiting(true);
      exitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setActive(false);
        setExiting(false);
        unlockScroll();
      }, EXIT_FADE_MS);
    };

    const animateProgress = (now: number) => {
      if (cancelled || finishedRef.current) return;
      const elapsed = Math.max(0, now - startedAt);
      let nextPct: number;
      if (elapsed <= MINIMUM_DISPLAY_MS) {
        const t = elapsed / MINIMUM_DISPLAY_MS;
        nextPct = Math.min(96, (1 - Math.pow(1 - t, 1.4)) * 96);
      } else {
        const extra = Math.min(1, (elapsed - MINIMUM_DISPLAY_MS) / (MAXIMUM_DISPLAY_MS - MINIMUM_DISPLAY_MS));
        nextPct = 96 + extra * 3;
      }
      setProgress(nextPct);
      if (elapsed < MAXIMUM_DISPLAY_MS) {
        frame = window.requestAnimationFrame(animateProgress);
      }
    };
    frame = window.requestAnimationFrame(animateProgress);

    // Safety cap: NEVER trap the user past 3000ms, even if a request stalls or fails.
    const remainingHard = Math.max(0, MAXIMUM_DISPLAY_MS - (performance.now() - startedAt));
    hardTimer = window.setTimeout(() => triggerExit(true), remainingHard);

    // Wait for auth session to be ready before kicking off authenticated preloads.
    if (ready && !preloadedRef.current) {
      preloadedRef.current = true;

      const routes = new Set<string>([...PANEL_PREFETCH_ROUTES[panel], pathname]);
      routes.forEach((href) => {
        try {
          router.prefetch(href);
        } catch {
          // Prefetch is best-effort.
        }
      });

      const tasks: Promise<unknown>[] = [
        document.fonts?.ready ?? Promise.resolve(),
        preloadPanelAssets(),
        ...preloadPanelData(panel),
      ];

      void Promise.allSettled(tasks).then(() => {
        if (cancelled) return;
        const elapsed = performance.now() - startedAt;
        const remaining = Math.max(0, MINIMUM_DISPLAY_MS - elapsed);
        completionTimer = window.setTimeout(() => triggerExit(false), remaining);
      });
    } else if (ready && preloadedRef.current) {
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, MINIMUM_DISPLAY_MS - elapsed);
      completionTimer = window.setTimeout(() => triggerExit(false), remaining);
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(hardTimer);
      window.clearTimeout(completionTimer);
      window.clearTimeout(exitTimer);
    };
  }, [active, mounted, panel, pathname, ready, router]);

  if (!mounted || !active) return null;

  const screen = (
    <motion.div
      className="panel-loading-screen"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading BoardPrep"
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: EXIT_FADE_MS / 1000, ease: "easeOut" }}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100dvh",
        zIndex: 99999,
        display: "grid",
        placeItems: "center",
      }}
    >
      <motion.div
        className="panel-loading-content"
        initial={{ opacity: 1, scale: 0.97 }}
        animate={{ opacity: 1, scale: exiting ? 1.015 : 1 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="panel-loading-logo">
          <Logo size="splash" words={false} />
        </div>
        <div
          className="panel-loading-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-label="Loading progress"
        >
          <div
            className="panel-loading-bar"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress / 100))})` }}
          />
        </div>
      </motion.div>
    </motion.div>
  );

  return createPortal(screen, document.body);
}
