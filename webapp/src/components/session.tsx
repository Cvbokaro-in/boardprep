"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { authIsLive, getSession, refreshSession, signOut } from "@/lib/auth";
import { clearCachedAccessToken } from "@/lib/apiAuth";
import { supabase } from "@/lib/supabase";
import type { AppRole, AppSession } from "@/lib/types";
import Icon from "@/components/Icon";
import ResumeBar from "@/components/ResumeBar";
import AvatarMenu from "@/components/AvatarMenu";
import TopStats from "@/components/TopStats";
import AnnouncementPopup from "@/components/AnnouncementPopup";
import Logo from "@/components/Logo";
import PanelLoadingScreen, { hasPostLoginFlag } from "@/components/PanelLoadingScreen";

const AskAiDock = dynamic(() => import("@/components/AskAiDock"), { ssr: false });

const SessionContext = createContext<AppSession | null>(null);

let cachedVerifiedSession: { session: AppSession; expiresAt: number } | null = null;
let inFlightSessionRefresh: Promise<AppSession | null> | null = null;
const SESSION_MEMO_TTL_MS = 45 * 1000;

export function useSession(): AppSession {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession must be used inside AppShell");
  return session;
}

function canAccessRoute(
  user: AppSession,
  layoutRole: AppRole,
  pathname: string
): boolean {
  // Admins can open every area (they preview teacher and student screens)
  if (user.role === "admin" || user.admin) return true;
  // Teachers: teacher screens only
  if (user.role === "teacher") {
    return (
      layoutRole === "teacher" &&
      !pathname.startsWith("/CVBKadmin") &&
      !pathname.startsWith("/student")
    );
  }
  // Students: student screens only
  if (
    layoutRole === "teacher" ||
    layoutRole === "admin" ||
    pathname.startsWith("/proffesor") ||
    pathname.startsWith("/CVBKadmin")
  ) {
    return false;
  }
  return true;
}

/*
 * Wraps signed-in pages.
 * Starts with null session on SSR & initial client render to guarantee 100% hydration matching,
 * renders a themed full-viewport hydration backdrop immediately so dark mode never flashes white,
 * then mounts from sessionStorage in useEffect and memoizes session verification.
 */
export default function AppShell({
  role,
  children,
}: {
  role: AppRole;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const isTeacherRoute = pathname.startsWith("/proffesor");
  const isAdminRoute = pathname.startsWith("/CVBKadmin");
  const isTeacherView = isTeacherRoute;

  const [mounted, setMounted] = useState(false);
  const [session, setSession] = useState<AppSession | null>(null);
  const [preloaderBlocking, setPreloaderBlocking] = useState<boolean>(() =>
    typeof window !== "undefined" ? hasPostLoginFlag() : false
  );

  useEffect(() => {
    if (!authIsLive) return;
    try {
      const {
        data: { subscription },
      } = supabase().auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          cachedVerifiedSession = null;
          clearCachedAccessToken();
        }
      });
      return () => subscription.unsubscribe();
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setMounted(true);
    const cached = getSession();
    if (cached && canAccessRoute(cached, role, pathname)) {
      setSession(cached);
    }

    const now = Date.now();
    if (
      cachedVerifiedSession &&
      now < cachedVerifiedSession.expiresAt &&
      cached &&
      cachedVerifiedSession.session.userId === cached.userId
    ) {
      if (!canAccessRoute(cachedVerifiedSession.session, role, pathname)) {
        router.replace(
          cachedVerifiedSession.session.role === "teacher"
            ? "/proffesor/dashboard"
            : "/student/dashboard"
        );
      } else {
        setSession(cachedVerifiedSession.session);
      }
      return () => {
        cancelled = true;
      };
    }

    (async () => {
      if (!inFlightSessionRefresh) {
        inFlightSessionRefresh = refreshSession().finally(() => {
          inFlightSessionRefresh = null;
        });
      }
      const current = await inFlightSessionRefresh;
      if (cancelled) return;
      const active = current ?? getSession();
      if (!active) {
        cachedVerifiedSession = null;
        router.replace("/login");
      } else {
        cachedVerifiedSession = {
          session: active,
          expiresAt: Date.now() + SESSION_MEMO_TTL_MS,
        };
        if (!canAccessRoute(active, role, pathname)) {
          router.replace(
            active.role === "teacher" ? "/proffesor/dashboard" : "/student/dashboard"
          );
        } else {
          setSession(active);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [role, pathname, router]);

  const isSessionReady = mounted && Boolean(session);

  const logout = () => {
    cachedVerifiedSession = null;
    signOut();
    router.replace("/login");
  };

  const isAdminUser = session ? session.role === "admin" || Boolean(session.admin) : false;
  const isTeacherUser = session ? session.role === "teacher" : false;
  const homeHref = isAdminUser
    ? "/CVBKadmin"
    : isTeacherUser
    ? "/proffesor/dashboard"
    : "/student/dashboard";

  const isDashboardHome =
    pathname === "/student/dashboard" ||
    pathname === "/proffesor" ||
    pathname === "/proffesor/dashboard" ||
    pathname === "/CVBKadmin";

  return (
    <>
      <PanelLoadingScreen
        panel={role}
        pathname={pathname}
        ready={isSessionReady}
        onBlockingChange={setPreloaderBlocking}
      />
      {!isSessionReady || !session || preloaderBlocking ? (
        <div className="panel-hydration-shell" aria-busy="true" />
      ) : (
        <SessionContext.Provider value={session}>
          <div className="app">
            <header className="topbar">
              <Link
                href={homeHref}
                className="logo-link"
                aria-label="BoardPrep, back to Home"
              >
                <Logo />
              </Link>
              <div className="top-right">
                {isAdminUser && (
                  <nav
                    className="tch-nav-switcher"
                    aria-label="Dashboard Switcher"
                  >
                    {isTeacherView ? (
                      <Link
                        href="/student/dashboard"
                        className="btn btn-ghost small"
                      >
                        <span className="tch-nav-label">
                          Student<span className="btn-label-extra">&nbsp;View</span>
                        </span>
                        <span className="tch-nav-arrow" aria-hidden="true">→</span>
                      </Link>
                    ) : (
                      <Link
                        href="/proffesor"
                        className="btn btn-ghost small"
                      >
                        <span className="tch-nav-label">
                          Teacher<span className="btn-label-extra">&nbsp;View</span>
                        </span>
                        <span className="tch-nav-arrow" aria-hidden="true">→</span>
                      </Link>
                    )}
                    {isAdminUser && !isAdminRoute && (
                      <Link
                        href="/CVBKadmin"
                        className="btn btn-ghost small"
                      >
                        <span className="tch-nav-label">
                          Admin<span className="btn-label-extra">&nbsp;Panel</span>
                        </span>
                        <span className="tch-nav-arrow" aria-hidden="true">→</span>
                      </Link>
                    )}
                  </nav>
                )}
                <span className="hi">Hi, {session.displayName}</span>
                {session.role === "student" && !isTeacherRoute && !isAdminRoute && <TopStats />}
                <AvatarMenu
                  name={session.displayName}
                  role={session.role}
                  admin={session.admin}
                  onLogout={logout}
                />
              </div>
            </header>

            <div className="app-body">
              <main className="main">
                {!isDashboardHome && !isTeacherRoute && !isAdminRoute && (
                  <Link
                    href={isTeacherUser ? "/proffesor/dashboard" : "/student/dashboard"}
                    className="back"
                  >
                    <span
                      style={{ display: "inline-flex", transform: "rotate(180deg)" }}
                    >
                      <Icon name="chevron" size={16} />
                    </span>
                    Back to {isTeacherUser ? "Teacher Hub" : "Study"}
                  </Link>
                )}
                {children}
              </main>
              <AskAiDock />
            </div>

            {(session.role === "student" || session.role === "teacher") && !session.admin && (
              <AnnouncementPopup userId={session.userId} role={session.role} />
            )}

            {session.role === "student" && !isTeacherRoute && !isAdminRoute && (
              <ResumeBar userId={session.userId} />
            )}
          </div>
        </SessionContext.Provider>
      )}
    </>
  );
}
