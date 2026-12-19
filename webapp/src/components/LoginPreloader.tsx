"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import Logo from "@/components/Logo";
import { refreshSession } from "@/lib/auth";
import { homeForRole } from "@/lib/routes";
import type { AppSession } from "@/lib/types";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type LoginPreloaderProps = {
  onSessionChecked?: (session: AppSession | null) => void;
  onComplete?: () => void;
};

const MINIMUM_DISPLAY_MS = 900;
const MAXIMUM_DISPLAY_MS = 6000;
const EXIT_FADE_MS = 260;

const LOGIN_PREFETCH_ROUTES = [
  "/verify-otp",
  "/student/dashboard",
  "/proffesor",
  "/CVBKadmin",
  "/",
];

function preloadLoginAssets(): Promise<void> {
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

/**
 * Minimal, theme-aware pre-login loading screen.
 * Silently preloads brand assets, fonts, route bundles, API health, and session state
 * before revealing /login (or redirecting straight to the dashboard if already signed in).
 */
export default function LoginPreloader({
  onSessionChecked,
  onComplete,
}: LoginPreloaderProps) {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [displayProgress, setDisplayProgress] = useState(10);

  const targetProgressRef = useRef(18);
  const finishedRef = useRef(false);
  const onSessionCheckedRef = useRef(onSessionChecked);
  onSessionCheckedRef.current = onSessionChecked;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useIsomorphicLayoutEffect(() => {
    setVisible(true);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let cancelled = false;
    let frame = 0;
    let completionTimer = 0;
    let hardTimer = 0;
    let exitTimer = 0;
    const startedAt = performance.now();

    const finish = (redirectHref?: string) => {
      if (cancelled || finishedRef.current) return;
      finishedRef.current = true;
      targetProgressRef.current = 100;
      setDisplayProgress(100);

      if (redirectHref) {
        document.body.style.overflow = prevOverflow;
        router.replace(redirectHref);
        return;
      }

      onCompleteRef.current?.();
      setExiting(true);
      exitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setVisible(false);
        setExiting(false);
        document.body.style.overflow = prevOverflow;
      }, EXIT_FADE_MS);
    };

    const tick = () => {
      if (cancelled || finishedRef.current) return;
      setDisplayProgress((prev) => {
        const target = targetProgressRef.current;
        if (prev < target) {
          const delta = Math.max(0.8, (target - prev) * 0.16);
          return Math.min(target, prev + delta);
        }
        const ceiling = Math.min(94, target + 4);
        if (prev < ceiling) return Math.min(ceiling, prev + 0.08);
        return prev;
      });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);

    hardTimer = window.setTimeout(() => finish(), MAXIMUM_DISPLAY_MS);

    let completedCount = 0;
    const totalTasks = 4;
    let activeSession: AppSession | null = null;

    const bumpProgress = () => {
      if (cancelled) return;
      completedCount += 1;
      const pct = Math.round(18 + (completedCount / totalTasks) * 78);
      targetProgressRef.current = Math.max(targetProgressRef.current, Math.min(96, pct));
    };

    const taskAssets = preloadLoginAssets().finally(bumpProgress);

    const taskSession = Promise.allSettled([
      fetch("/api/health", { credentials: "same-origin", cache: "no-store" }).catch(() => undefined),
      refreshSession()
        .then((s) => {
          activeSession = s;
          onSessionCheckedRef.current?.(s);
        })
        .catch(() => {
          onSessionCheckedRef.current?.(null);
        }),
    ]).finally(bumpProgress);

    const taskRoutes = new Promise<void>((resolve) => {
      LOGIN_PREFETCH_ROUTES.forEach((href) => {
        try {
          router.prefetch(href);
        } catch {
          // Best-effort prefetch
        }
      });
      window.setTimeout(resolve, 180);
    }).finally(bumpProgress);

    const taskCache = new Promise<void>((resolve) => {
      try {
        void localStorage.getItem("boardprep.theme");
        void localStorage.getItem("boardprep.class");
      } catch {
        // Ignore storage errors in restricted modes
      }
      window.requestAnimationFrame(() => resolve());
    }).finally(bumpProgress);

    void Promise.allSettled([taskAssets, taskSession, taskRoutes, taskCache]).then(() => {
      if (cancelled) return;
      targetProgressRef.current = 100;
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, MINIMUM_DISPLAY_MS - elapsed);
      completionTimer = window.setTimeout(() => {
        if (activeSession) {
          finish(homeForRole(activeSession.role));
        } else {
          finish();
        }
      }, remaining);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(hardTimer);
      window.clearTimeout(completionTimer);
      window.clearTimeout(exitTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [router]);

  if (!visible) return null;

  const pctRounded = Math.round(Math.max(0, Math.min(100, displayProgress)));

  return (
    <motion.div
      className="panel-loading-screen"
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
}
