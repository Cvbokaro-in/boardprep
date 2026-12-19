"use client";

import { useCallback, useEffect, useRef } from "react";
import { fits, PARTS } from "@/lib/pow";

const SLICE_MS = 10; // work in short slices so typing and animations stay smooth
const FRESH_MS = 8 * 60 * 1000; // the server accepts a puzzle for 10 minutes

async function solve(signal: AbortSignal): Promise<string> {
  const res = await fetch("/api/auth/check", { cache: "no-store", signal });
  if (!res.ok) throw new Error("No puzzle");
  const { id, exp, sig } = (await res.json()) as { id: string; exp: number; sig: string };
  const answers: number[] = [];
  let answer = 0;
  while (answers.length < PARTS) {
    const until = performance.now() + SLICE_MS;
    while (answers.length < PARTS && performance.now() < until) {
      for (let i = 0; i < 200; i++, answer++) {
        if (!fits(id, answers.length, answer)) continue;
        answers.push(answer);
        answer = -1; // the loop's ++ starts the next part at 0
        if (answers.length === PARTS) break;
      }
    }
    if (signal.aborted) throw new Error("Stopped");
    await new Promise((next) => setTimeout(next, 0));
  }
  return `${id}.${exp}.${sig}.${answers.join("-")}`;
}

/*
 * The invisible bot check for the sign-in forms (server side: config/humanCheck.ts). It starts solving when the form opens, so by the
 * time someone has typed their email the answer is ready. Each answer works once; call getProof() for every request.
 */
export function useHumanCheck() {
  const ready = useRef<{ proof: Promise<string>; at: number } | null>(null);
  const stop = useRef<AbortController | null>(null);

  const start = useCallback(() => {
    stop.current ??= new AbortController();
    const proof = solve(stop.current.signal);
    proof.catch(() => undefined); // reported by getProof(), not as an unhandled rejection
    ready.current = { proof, at: Date.now() };
  }, []);

  useEffect(() => {
    start();
    return () => {
      stop.current?.abort();
      stop.current = null;
      ready.current = null;
    };
  }, [start]);

  return useCallback(async (): Promise<string> => {
    if (ready.current && Date.now() - ready.current.at > FRESH_MS) ready.current = null;
    const prepared = ready.current;
    ready.current = null;
    let proof: string | null = null;
    try {
      proof = prepared ? await prepared.proof : null;
    } catch {
      /* the first try may have been offline: solve a new one below */
    }
    if (!proof) proof = await solve((stop.current ??= new AbortController()).signal);
    start(); // have the next one ready, for a resend or a second try
    return proof;
  }, [start]);
}
