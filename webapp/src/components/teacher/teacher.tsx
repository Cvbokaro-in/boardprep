"use client";

import { ALL_SUBJECT_NAMES } from "@/lib/subjects";
import { createContext, useContext, useEffect, useState } from "react";
import { apiCall } from "@/lib/apiAuth";
import type { TeacherOverview } from "@/functions/teacherOverview";

/*
 * Shared pieces of the teacher dashboard: the "which class" choice that every teacher page follows,
 * and a tiny helper that keeps a teacher's entries in this browser.
 */

export const SUBJECT = "Mathematics";
export const TEACHER_SUBJECTS = ALL_SUBJECT_NAMES;

/** Class ids look like "10a"; people read them as "10-A". */
export const className = (id: string) => id.replace(/^(\d+)(.+)$/, (_, level: string, section: string) => `${level}-${section.toUpperCase()}`);
export const inSel = (sel: string, id: string) => sel === "all" || sel === id;
export const scopeText = (sel: string) => (sel === "all" ? "all your classes" : `Class ${className(sel)}`);

/** Keeps a value in this browser. Loads immediately on client and saves on every change. */
export function useStored<T>(key: string, init: T): [T, (v: T) => void, boolean] {
  const [value, setValue] = useState<T>(init);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      /* storage can be blocked: start with the default */
    }
    setReady(true);
  }, [key]);
  const set = (v: T) => {
    setValue(v);
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* ignore: the page still works for this visit */
    }
  };
  return [value, set, ready];
}

const Ctx = createContext<{ sel: string; setSel: (s: string) => void }>({ sel: "all", setSel: () => undefined });
export const useClassChoice = () => useContext(Ctx);
export const ClassChoiceProvider = Ctx.Provider;

const SubjectCtx = createContext(SUBJECT);
export const useTeacherSubject = () => useContext(SubjectCtx);
export const TeacherSubjectProvider = SubjectCtx.Provider;

export const dayLabel = (i: number) => {
  const d = new Date(Date.now() + i * 86_400_000);
  const name = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString(undefined, { weekday: "long" });
  return `${name} · ${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
};


/* ---- Live class data (from /api/teacher/overview) ---- */
type OverviewState = { data: TeacherOverview | null; loading: boolean; error: string | null; reload: () => void };
const OverviewCtx = createContext<OverviewState>({ data: null, loading: true, error: null, reload: () => undefined });
export const useOverview = () => useContext(OverviewCtx);

export function useOverviewLoader(): OverviewState {
  const [data, setData] = useState<TeacherOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiCall<TeacherOverview>("/api/teacher/overview", undefined, {
      forceNetwork: tick > 0,
      onUpdate: (fresh) => !cancelled && setData(fresh),
    })
      .then((d) => {
        if (cancelled) return;
        if (d) {
          setData(d);
          setError(null);
        } else setError("Could not reach the server.");
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load class data."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [tick]);
  return { data, loading, error, reload: () => setTick((n) => n + 1) };
}
export const OverviewProvider = OverviewCtx.Provider;
