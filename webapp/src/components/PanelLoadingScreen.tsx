"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import LoaderStage from "@/components/LoaderStage";
import { apiCall } from "@/lib/apiAuth";
import { getSession } from "@/lib/auth";
import { loadAllAnnouncements, loadStudentAnnouncements } from "@/lib/announcements";
import { loadAllDoubts, loadDoubts } from "@/lib/doubts";
import { fetchMocks, fetchResults } from "@/lib/mocks";
import { loadStudentSection } from "@/lib/profile";
import { loadStudentQotd, loadTeacherQotd } from "@/lib/qotd";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type PanelLoadingScreenProps = {
  panel: "student" | "teacher" | "admin";
  pathname: string;
  ready?: boolean;
  onBlockingChange?: (blocking: boolean) => void;
};

export const POST_LOGIN_LOADER_KEY = "showPostLoginLoader";

const MINIMUM_DISPLAY_MS = 1050;
const MAXIMUM_DISPLAY_MS = 9000;
const EXIT_FADE_MS = 260;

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
    "/proffesor",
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

export function hasPostLoginFlag(): boolean {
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
  return Promise.allSettled([
    document.fonts?.ready ?? Promise.resolve(),
    ...srcs.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = src;
        })
    ),
  ]).then(() => undefined);
}

function buildPreloadTasks(panel: PanelLoadingScreenProps["panel"]): Array<() => Promise<unknown>> {
  const session = getSession();
  const warmHealth = () =>
    fetch("/api/health", { credentials: "same-origin", cache: "no-store" }).catch(() => undefined);

  const baseTask = () => Promise.allSettled([preloadPanelAssets(), warmHealth()]);
  if (!session) return [baseTask];

  if (panel === "student") {
    const classLevel = readStoredClassLevel();
    return [
      baseTask,
      () => Promise.allSettled([fetchMocks({ classLevel }), fetchResults()]),
      () => Promise.allSettled([loadStudentAnnouncements(classLevel), loadStudentQotd(classLevel)]),
      () =>
        Promise.allSettled([
          loadStudentSection(session.userId),
          loadDoubts(session.userId),
          apiCall("/api/leaderboard", undefined, { ttlMs: 120 * 1000 }),
        ]),
    ];
  }

  if (panel === "teacher") {
    return [
      baseTask,
      () => Promise.allSettled([apiCall("/api/teacher/overview", undefined, { ttlMs: 120 * 1000 })]),
      () => Promise.allSettled([fetchMocks(), loadTeacherQotd()]),
      () => Promise.allSettled([loadAllDoubts(), loadAllAnnouncements()]),
    ];
  }

  return [
    baseTask,
    () => Promise.allSettled([apiCall("/api/admin/dashboard", undefined, { ttlMs: 120 * 1000 })]),
    () =>
      Promise.allSettled([
        apiCall("/api/admin/users", undefined, { ttlMs: 120 * 1000 }).catch(() => undefined),
        apiCall("/api/admin/curriculum", undefined, { ttlMs: 120 * 1000 }).catch(() => undefined),
      ]),
    () => Promise.allSettled([loadAllDoubts(), loadAllAnnouncements()]),
  ];
}

/**
 * Minimal, theme-aware post-login loading screen.
 * Silently preloads all panel data, routes, fonts, and assets into the client cache
 * before revealing the dashboard so zero skeletons flash after exit.
 */
export default function PanelLoadingScreen({
  panel,
  pathname,
  ready = true,
  onBlockingChange,
}: PanelLoadingScreenProps) {
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [displayProgress, setDisplayProgress] = useState(8);

  const readyRef = useRef(ready);
  readyRef.current = ready;
  const onBlockingChangeRef = useRef(onBlockingChange);
  onBlockingChangeRef.current = onBlockingChange;

  const targetProgressRef = useRef(14);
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

  useIsomorphicLayoutEffect(() => {
    setMounted(true);
    if (!checkedRef.current) {
      checkedRef.current = true;
      if (hasPostLoginFlag()) {
        startedAtRef.current = performance.now();
        finishedRef.current = false;
        preloadedRef.current = false;
        targetProgressRef.current = 14;
        setExiting(false);
        setDisplayProgress(8);
        setActive(true);
        onBlockingChangeRef.current?.(true);
      } else {
        onBlockingChangeRef.current?.(false);
      }
    }
    return () => {
      unlockScroll();
      onBlockingChangeRef.current?.(false);
    };
  }, [panel]);

  useEffect(() => {
    if (!mounted || !active) return;

    lockScroll();

    let cancelled = false;
    let frame = 0;
    let completionTimer = 0;
    let hardTimer = 0;
    let revealFrame = 0;
    let exitTimer = 0;

    if (startedAtRef.current <= 0) {
      startedAtRef.current = performance.now();
    }
    const startedAt = startedAtRef.current;

    const triggerExit = (force = false) => {
      if (cancelled || finishedRef.current) return;
      if (!force && !readyRef.current) {
        targetProgressRef.current = Math.max(targetProgressRef.current, 94);
        return;
      }
      finishedRef.current = true;
      clearPostLoginFlag();
      targetProgressRef.current = 100;
      setDisplayProgress(100);

      onBlockingChangeRef.current?.(false);
      revealFrame = window.requestAnimationFrame(() => {
        if (cancelled) return;
        setExiting(true);
        exitTimer = window.setTimeout(() => {
          if (cancelled) return;
          setActive(false);
          setExiting(false);
          unlockScroll();
        }, EXIT_FADE_MS);
      });
    };

    const tick = () => {
      if (cancelled || finishedRef.current) return;
      setDisplayProgress((prev) => {
        const target = targetProgressRef.current;
        if (prev < target) {
          const delta = Math.max(0.65, (target - prev) * 0.14);
          return Math.min(target, prev + delta);
        }
        const ceiling = Math.min(94, target + 4);
        if (prev < ceiling) return Math.min(ceiling, prev + 0.08);
        return prev;
      });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);

    const remainingHard = Math.max(0, MAXIMUM_DISPLAY_MS - (performance.now() - startedAt));
    hardTimer = window.setTimeout(() => triggerExit(true), remainingHard);

    if (ready && !preloadedRef.current) {
      preloadedRef.current = true;

      const routes = new Set<string>([...PANEL_PREFETCH_ROUTES[panel], pathname]);
      routes.forEach((href) => {
        try {
          router.prefetch(href);
        } catch {
          // Best-effort prefetch
        }
      });

      const tasks = buildPreloadTasks(panel);
      const total = tasks.length;
      let done = 0;
      targetProgressRef.current = 20;

      const wrapped = tasks.map((run) =>
        run()
          .catch(() => undefined)
          .finally(() => {
            if (cancelled) return;
            done += 1;
            const pct = Math.round(18 + (done / total) * 78);
            targetProgressRef.current = Math.max(targetProgressRef.current, Math.min(96, pct));
          })
      );

      void Promise.allSettled(wrapped).then(() => {
        if (cancelled) return;
        targetProgressRef.current = 100;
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
      window.cancelAnimationFrame(revealFrame);
      window.clearTimeout(hardTimer);
      window.clearTimeout(completionTimer);
      window.clearTimeout(exitTimer);
    };
  }, [active, mounted, panel, pathname, ready, router]);

  if (!mounted || !active) return null;

  const pctRounded = Math.round(Math.max(0, Math.min(100, displayProgress)));

  const screen = (
    <motion.div
      className="panel-loading-screen bp-loader"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading BoardPrep"
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: EXIT_FADE_MS / 1000, ease: [0.22, 1, 0.36, 1] }}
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
      <div className="panel-loading-ambient" aria-hidden="true" />
      <motion.div
        className="panel-loading-card"
        initial={{ opacity: 1, scale: 0.98 }}
        animate={{ opacity: 1, scale: exiting ? 1.02 : 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="panel-loading-head">
          <div className="panel-loading-logo">
            <span className="panel-loading-halo" aria-hidden="true" />
            <Logo size="splash" words={false} />
          </div>
          <span className="panel-loading-wordmark">
            Board<em>Prep</em>
          </span>
        </div>

        <div className="panel-loading-progress-wrap">
          <div
            className="panel-loading-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pctRounded}
            aria-label="Loading"
          >
            <div
              className="panel-loading-bar"
              style={{
                transform: `scaleX(${Math.max(0.02, Math.min(1, displayProgress / 100))})`,
              }}
            />
          </div>
          <span className="panel-loading-simple-label">Loading…</span>
        </div>
      </motion.div>
    </motion.div>
  );

  return createPortal(screen, document.body);
}
