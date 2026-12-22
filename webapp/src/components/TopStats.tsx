"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import GsapNumber from "@/components/GsapNumber";
import type { LeaderEntry } from "@/functions/leaderboard";
import Icon from "@/components/Icon";
import { apiCall } from "@/lib/apiAuth";
import { getCached } from "@/lib/clientCache";
import { XP_EVENT, announceXp } from "@/lib/xp";
import { loadGsap } from "@/lib/fx";
import { shouldSkipMotion } from "@/lib/lite";
import type { LeaderboardData } from "@/functions/leaderboard";

/*
 * Two dark "cutouts" in the top bar for students:
 *  - the streak card: a flame, "7 days", "streak". The flame turns orange once today's 15 minutes are done.
 *  - the rank stepper: [up] [your rank] [down]. Up opens a list with how many people are above you and the nearest of them,
 *    down the same for below. You are in both lists. This is the only leaderboard students see.
 *
 * The streak grows by one for every day the student spends at least 15 minutes on the platform. This component also does the
 * counting: while the page is visible and the student is actually using it (touched or typed within the last minute), it adds up
 * the seconds and reports them to the server a little at a time. The flame turns orange once today's 15 minutes are done.
 */
const IDLE_MS = 60_000;

/** Which part of the app a page belongs to, so the admin can see where study time goes. */
function areaOf(path: string): string {
  if (path.startsWith("/student/tests") || path.startsWith("/student/mock-tests")) return "mock_test";
  if (path.startsWith("/student/revision")) return "revision";
  if (path.startsWith("/student/books")) return "books";
  if (path.startsWith("/student/pyqs")) return "pyqs";
  if (path.startsWith("/student/doubts")) return "doubts";
  if (path.startsWith("/student/ai-chat")) return "ai_chat";
  if (path.startsWith("/student/results")) return "results";
  if (path.startsWith("/student/profile")) return "profile";
  if (path.startsWith("/student/dashboard")) return "dashboard";
  return "other";
}
const REPORT_EVERY = 30; // seconds

export default function TopStats({ passive = false }: { passive?: boolean }) {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [today, setToday] = useState(0); // seconds spent today, including those not yet reported
  const todayRef = useRef(0);
  const unsent = useRef(0);
  const unsentBy = useRef<Record<string, number>>({});
  const pathname = usePathname() ?? "";
  const areaRef = useRef("other");
  areaRef.current = areaOf(pathname);
  const lastInput = useRef(Date.now());
  const countedAtLoad = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tracking = useRef(true);

  useEffect(() => {
    let alive = true;
    const apply = (d: LeaderboardData | null) => {
      if (!alive || !d) return;
      setData(d);
      todayRef.current = Math.max(todayRef.current, d.todaySeconds);
      countedAtLoad.current = d.todaySeconds >= d.goalSeconds;
      setToday(todayRef.current);
    };
    const cached = getCached<LeaderboardData>("api:/api/leaderboard");
    if (cached) apply(cached);
    apiCall<LeaderboardData>("/api/leaderboard", undefined, {
      ttlMs: 60 * 1000,
      onUpdate: apply,
    })
      .then(apply)
      .catch(() => undefined);
    const refresh = window.setInterval(() => {
      if (document.visibilityState === "visible") apiCall<LeaderboardData>("/api/leaderboard", undefined, { forceNetwork: true }).then(apply).catch(() => undefined);
    }, 30_000);
    // XP earned somewhere (test, daily question, sheet...): fly a "+XP" chip into the rank pills, then fetch the new ranks.
    const reload = () => apiCall<LeaderboardData>("/api/leaderboard", undefined, { forceNetwork: true }).then(apply).catch(() => undefined);
    const onXp = (ev: Event) => {
      const { xp, x, y } = (ev as CustomEvent<{ xp: number; x: number | null; y: number | null }>).detail;
      const targets = [...(rootRef.current?.querySelectorAll<HTMLElement>(".tb-step") ?? [])].filter((t) => t.getBoundingClientRect().width > 0);
      if (shouldSkipMotion() || targets.length === 0) {
        void reload();
        return;
      }
      const sx = x ?? window.innerWidth / 2;
      const sy = y ?? window.innerHeight / 2;
      void loadGsap().then(({ gsap }) => {
        let pending = targets.length;
        targets.forEach((t, i) => {
          const r = t.getBoundingClientRect();
          const chip = document.createElement("div");
          chip.className = "xp-chip";
          chip.textContent = `+${xp} XP`;
          chip.style.left = `${sx}px`;
          chip.style.top = `${sy}px`;
          document.body.appendChild(chip);
          gsap.fromTo(chip, { scale: 0.4, opacity: 0 }, { scale: 1.15, opacity: 1, duration: 0.3, delay: i * 0.12, ease: "back.out(2)" });
          gsap.to(chip, {
            left: r.left + r.width / 2,
            top: r.top + r.height / 2,
            scale: 0.6,
            duration: 0.9,
            delay: 0.45 + i * 0.12,
            ease: "power2.in",
            onComplete: () => {
              chip.remove();
              gsap.fromTo(t, { scale: 1.12 }, { scale: 1, duration: 0.5, ease: "elastic.out(1,0.5)" });
              if (--pending === 0) void reload(); // ranks count up to the new number when they arrive
            },
          });
        });
      });
    };
    window.addEventListener(XP_EVENT, onXp);
    return () => {
      alive = false;
      window.clearInterval(refresh);
      window.removeEventListener(XP_EVENT, onXp);
    };
  }, []);

  useEffect(() => {
    if (passive) return; // the bottom copy only displays; the top one counts study time
    const touch = () => {
      lastInput.current = Date.now();
    };
    const flush = async () => {
      const seconds = unsent.current;
      if (seconds <= 0 || !tracking.current) return;
      unsent.current = 0;
      const areas = unsentBy.current;
      unsentBy.current = {};
      try {
        const r = await apiCall<{ todaySeconds: number; xp?: number }>("/api/activity/time", undefined, { method: "POST", body: { seconds, areas } });
        if (r?.xp) announceXp(r.xp); // daily 15-minute goal reached
        if (r && typeof r.todaySeconds === "number" && r.todaySeconds > todayRef.current) {
          todayRef.current = r.todaySeconds;
          setToday(r.todaySeconds);
        }
      } catch {
        tracking.current = false; // study time is not set up on the server yet, so the older streak rule stays in charge
      }
    };
    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible" || Date.now() - lastInput.current > IDLE_MS) return;
      unsent.current += 1;
      unsentBy.current[areaRef.current] = (unsentBy.current[areaRef.current] ?? 0) + 1;
      todayRef.current += 1;
      if (todayRef.current % 5 === 0) setToday(todayRef.current);
      if (unsent.current >= REPORT_EVERY) void flush();
    }, 1000);
    const hide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(tick);
      events.forEach((e) => window.removeEventListener(e, touch));
      document.removeEventListener("visibilitychange", hide);
      void flush();
    };
  }, [passive]);

  const goal = data?.goalSeconds ?? 900;
  const done = today >= goal;
  const base = data?.me?.streak ?? 0;
  // The server's streak already includes today if the goal was reached before this page opened; otherwise add today as soon as it is reached.
  const streak = base + (!countedAtLoad.current && done && tracking.current ? 1 : 0);
  // the lower copy ranks you inside your section, the top one in the whole class
  const mins = Math.min(Math.floor(today / 60), Math.floor(goal / 60));
  const tip = done ? `${streak} day streak. Today counted.` : `${streak} day streak. ${mins} of ${Math.floor(goal / 60)} minutes today`;

  return (
    <div ref={rootRef} className={`top-stats${passive ? " bottom" : ""}`} aria-label="Your streak and rank">
      <span className={`tb-streak${done ? " done" : ""}`} title={tip} aria-label={tip} role="img">
        <Icon name="flame" size={17} />
        <span className="tb-streak-txt">
          <span className="tb-streak-num">
            <b><GsapNumber to={streak} duration={1.2} /></b>
            <em>{streak === 1 ? "day" : "days"}</em>
          </span>
          <small>streak</small>
        </span>
      </span>

      {data && <Stepper data={data} streak={streak} scope="class" />}
      {data && <Stepper data={data} streak={streak} scope="section" />}
    </div>
  );
}

/* One rank pill: [up] rank [down]. Rank is worked out from points, which grow with mock tests, daily questions and other activity. */
function Stepper({ data, streak, scope }: { data: LeaderboardData; streak: number; scope: "class" | "section" }) {
  const [pop, setPop] = useState<"up" | "down" | null>(null);
  const [full, setFull] = useState(false);
  const stepRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!full) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [full]);
  useEffect(() => {
    if (!pop) return;
    const out = (e: PointerEvent) => {
      if (!stepRef.current?.contains(e.target as Node)) setPop(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPop(null);
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc);
    };
  }, [pop]);

  const isSection = scope === "section";
  const board = isSection ? data.sectionBoard : data.classBoard;
  const size = isSection ? data.sectionSize : data.classSize;
  const scopeName = isSection ? `section ${data.classLevel}-${data.section}` : `Class ${data.classLevel}`;
  const found = board.findIndex((e) => e.isMe);
  // Someone with no activity yet is not on the board: show them just after the last ranked student.
  const me: LeaderEntry =
    found >= 0
      ? board[found]
      : { rank: size + 1, id: "me", name: "You", points: 0, avg: 0, streak, attempts: 0, activeDays: 0, section: data.section, isMe: true };
  const meIdx = found >= 0 ? found : board.length;
  const aboveCount = meIdx;
  const belowCount = found >= 0 ? Math.max(0, size - meIdx - 1) : 0;
  const above = board.slice(Math.max(0, meIdx - 5), meIdx);
  const below = found >= 0 ? board.slice(meIdx + 1, meIdx + 6) : [];
  const list = pop === "up" ? above : below;
  const count = pop === "up" ? aboveCount : belowCount;
  const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);
  const youRow = (
    <li className="me">
      <span>#{me.rank}</span>
      <b>You</b>
      <em>{me.points} XP</em>
    </li>
  );

  return (
    <div className="tb-step-wrap">
      <small className="tb-step-label">{isSection ? `Section ${data.section}` : `Class ${data.classLevel}`}</small>
      <div className="tb-step" ref={stepRef}>
        <button type="button" className={`tb-arrow up${pop === "up" ? " on" : ""}`} aria-label={`Show the people ranked above you in ${scopeName}`} aria-expanded={pop === "up"} onClick={() => setPop((p) => (p === "up" ? null : "up"))}>
          <Icon name="chevron" size={18} />
        </button>
        <span className="tb-rank" title={`Your rank in ${scopeName}, ${me.points} XP`}>
          <GsapNumber to={me.rank} duration={1.2} />
        </span>
        <button type="button" className={`tb-arrow down${pop === "down" ? " on" : ""}`} aria-label={`Show the people ranked below you in ${scopeName}`} aria-expanded={pop === "down"} onClick={() => setPop((p) => (p === "down" ? null : "down"))}>
          <Icon name="chevron" size={18} />
        </button>
        {pop && (
          <div className="tb-pop" role="dialog" aria-label={pop === "up" ? "People above you" : "People below you"}>
            <p className="tb-pop-h">
              <b>{people(count)}</b> {pop === "up" ? "above you" : "below you"} in {scopeName}
            </p>
            <ol>
              {pop === "down" && youRow}
              {list.map((e) => (
                <li key={e.id}>
                  <span>#{e.rank}</span>
                  <b>{e.name}</b>
                  <em>{e.points} XP</em>
                </li>
              ))}
              {pop === "up" && youRow}
            </ol>
            {count === 0 && <p className="tb-pop-none">{pop === "up" ? "You are at the top." : "Nobody is below you yet."}</p>}
            {count > list.length && <p className="tb-pop-none">and {people(count - list.length)} more</p>}
            <button type="button" className="tb-pop-all" onClick={() => { setPop(null); setFull(true); }}>View full top 50</button>
          </div>
        )}
        {full && typeof document !== "undefined" && createPortal(
          <div className="tb-full" role="dialog" aria-modal="true" aria-label={`Top 50 in ${scopeName}`} onClick={() => setFull(false)}>
            <div className="tb-full-card" onClick={(e) => e.stopPropagation()}>
              <header>
                <h3>Top 50 · {scopeName}</h3>
                <button type="button" aria-label="Close" onClick={() => setFull(false)}><Icon name="close" size={18} /></button>
              </header>
              <ol>
                {board.slice(0, 50).map((e) => (
                  <li key={e.id} className={e.isMe ? "me" : ""}>
                    <span>#{e.rank}</span>
                    <b>{e.isMe ? `${e.name} (You)` : e.name}</b>
                    <small>{data.classLevel}-{e.section}</small>
                    <em>{e.points} XP</em>
                  </li>
                ))}
                {found >= 50 && (
                  <li className="me">
                    <span>#{me.rank}</span>
                    <b>{me.name} (You)</b>
                    <small>{data.classLevel}-{me.section}</small>
                    <em>{me.points} XP</em>
                  </li>
                )}
              </ol>
            </div>
          </div>,
          document.body
        )}
      </div>
    </div>
  );
}
