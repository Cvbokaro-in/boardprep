"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import Logo from "@/components/Logo";

type PanelLoadingScreenProps = {
  panel: "student" | "teacher" | "admin";
  pathname: string;
  ready?: boolean;
};

const MINIMUM_DISPLAY_MS = 2000;
const MAXIMUM_DISPLAY_MS = 3000;

const panelEndpoints: Record<PanelLoadingScreenProps["panel"], string[]> = {
  student: ["/api/health", "/api/profile"],
  teacher: ["/api/health", "/api/teacher/overview"],
  admin: ["/api/health", "/api/admin/dashboard"],
};

function routeEndpoints(pathname: string): string[] {
  if (pathname.includes("announcements")) return ["/api/announcements"];
  if (pathname.includes("qotd")) return ["/api/qotd"];
  return [];
}

export default function PanelLoadingScreen({ panel, pathname, ready = true }: PanelLoadingScreenProps) {
  const router = useRouter();
  const routeKey = `boardprep.panel-route.${panel}.${pathname}`;
  const [mounted, setMounted] = useState(false);
  const [checked, setChecked] = useState(false);
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(0);
  const previousOverflow = useRef("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let seen = false;
    let loginTransition = false;
    try {
      seen = sessionStorage.getItem(routeKey) === "1";
      loginTransition = sessionStorage.getItem("boardprep.panel-login-transition") === "1";
    } catch {
      seen = false;
    }
    setChecked(true);
    setExiting(false);
    setProgress(0);
    setVisible(loginTransition || !seen);
  }, [routeKey]);

  useEffect(() => {
    if (!checked || !visible) return;

    const previous = document.body.style.overflow;
    previousOverflow.current = previous;
    document.body.style.overflow = "hidden";

    let finished = false;
    let exitTimer = 0;
    let hardTimer = 0;
    let completionTimer = 0;
    let frame = 0;
    const startedAt = performance.now();

    const markReadyAndExit = () => {
      if (finished) return;
      if (!ready) {
        setProgress(100);
        return;
      }
      finished = true;
      try {
        sessionStorage.setItem(routeKey, "1");
        sessionStorage.removeItem("boardprep.panel-login-transition");
      } catch {
        // Session storage can be unavailable in privacy modes.
      }
      setProgress(100);
      setExiting(true);
      exitTimer = window.setTimeout(() => {
        setVisible(false);
        document.body.style.overflow = previousOverflow.current;
      }, 180);
    };

    const animateProgress = (now: number) => {
      const elapsed = now - startedAt;
      setProgress(Math.min(100, (elapsed / MINIMUM_DISPLAY_MS) * 100));
      if (elapsed < MINIMUM_DISPLAY_MS) frame = window.requestAnimationFrame(animateProgress);
    };
    frame = window.requestAnimationFrame(animateProgress);

    hardTimer = window.setTimeout(markReadyAndExit, MAXIMUM_DISPLAY_MS);

    const preload = async () => {
      const endpoints = [...new Set([...panelEndpoints[panel], ...routeEndpoints(pathname)])];
      const tasks: Promise<unknown>[] = [
        document.fonts?.ready ?? Promise.resolve(),
        ...endpoints.map(async (endpoint) => {
          const controller = new AbortController();
          const timeout = window.setTimeout(() => controller.abort(), 2500);
          try {
            await fetch(endpoint, {
              credentials: "same-origin",
              cache: "no-store",
              signal: controller.signal,
            });
          } catch {
            // Optional preloads may fail; the page keeps its existing fallback handling.
          } finally {
            window.clearTimeout(timeout);
          }
        }),
      ];

      try {
        router.prefetch(pathname);
      } catch {
        // Prefetch is best-effort.
      }

      await Promise.allSettled(tasks);
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, MINIMUM_DISPLAY_MS - elapsed);
      completionTimer = window.setTimeout(markReadyAndExit, remaining);
    };

    void preload();

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(hardTimer);
      window.clearTimeout(completionTimer);
      window.clearTimeout(exitTimer);
      document.body.style.overflow = previousOverflow.current;
    };
  }, [checked, panel, pathname, ready, routeKey, router, visible]);

  if (!mounted || !checked || !visible) return null;

  const screen = (
    <motion.div
      className="panel-loading-screen"
      role="status"
      aria-live="polite"
      aria-busy="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      <motion.div
        className="panel-loading-content"
        initial={{ opacity: 0, scale: 0.96 }}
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
        >
          <div className="panel-loading-bar" style={{ width: `${progress}%` }} />
        </div>
      </motion.div>
      <style jsx>{`
        .panel-loading-screen {
          position: fixed !important;
          inset: 0 !important;
          width: 100vw !important;
          height: 100dvh !important;
          z-index: 2147483647 !important;
          display: grid;
          place-items: center;
          background: #ffffff;
          opacity: 1;
        }
        .panel-loading-content {
          width: min(240px, calc(100vw - 48px));
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 22px;
        }
        .panel-loading-logo {
          width: 88px;
          height: 88px;
          display: grid;
          place-items: center;
          border-radius: 22px;
          box-shadow: 0 12px 38px rgba(0, 0, 0, 0.08);
        }
        .panel-loading-logo :global(.logo-lockup) {
          width: 72px;
          height: 72px;
          display: grid;
          place-items: center;
        }
        .panel-loading-logo :global(.logo-mark) {
          width: 72px;
          height: 72px;
          object-fit: contain;
        }
        .panel-loading-track {
          width: 100%;
          height: 4px;
          overflow: hidden;
          border-radius: 999px;
          background: rgba(0, 0, 0, 0.12);
        }
        .panel-loading-bar {
          height: 100%;
          border-radius: inherit;
          background: #111111;
          will-change: width;
        }
        @media (prefers-reduced-motion: reduce) {
          .panel-loading-content {
            transform: none !important;
          }
        }
      `}</style>
    </motion.div>
  );

  return createPortal(screen, document.body);
}
