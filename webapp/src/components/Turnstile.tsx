"use client";

import { useCallback, useRef, useState } from "react";
import { getTurnstileSiteKey } from "@/lib/supabase";

type TurnstileApi = {
  render(el: HTMLElement, options: Record<string, unknown>): string | undefined;
  execute(id: string): void;
  reset(id: string): void;
  remove(id: string): void;
};
type Waiting = { resolve: (token: string) => void; reject: (err: Error) => void };

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const LOAD_MS = 15_000;
const SOLVE_MS = 90_000; // long enough for the rare visitor who is asked to tick a box

const api = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;

let loading: Promise<TurnstileApi> | null = null;
function loadApi(): Promise<TurnstileApi> {
  const ready = api();
  if (ready) return Promise.resolve(ready);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null; // a later try may load it again
      script.remove();
      reject(new Error("Turnstile did not load"));
    };
    const timer = window.setTimeout(fail, LOAD_MS);
    script.src = SCRIPT;
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timer);
      fail();
    };
    script.onload = () => {
      window.clearTimeout(timer);
      const loaded = api();
      if (loaded) resolve(loaded);
      else fail();
    };
    document.head.appendChild(script);
  });
  return loading;
}

/*
 * Cloudflare Turnstile for the sign-in forms. It stays invisible and takes no room in the layout unless Cloudflare wants the visitor
 * to tick a box. Put `widget` inside the form and call `getToken()` for each check: a token works only once.
 * Without a site key it does nothing and getToken() gives "" (the server decides whether that is allowed).
 */
export function useTurnstile() {
  const [asking, setAsking] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);
  const waiting = useRef<Waiting | null>(null);

  const attach = useCallback((el: HTMLDivElement | null) => {
    box.current = el;
    if (el) {
      if (getTurnstileSiteKey()) void loadApi().catch(() => undefined); // start early, so the button does not wait for the download
      return;
    }
    waiting.current?.reject(new Error("The form was closed"));
    waiting.current = null;
    if (widgetId.current) api()?.remove(widgetId.current);
    widgetId.current = null;
  }, []);

  const getToken = useCallback(async (): Promise<string> => {
    const sitekey = getTurnstileSiteKey();
    if (!sitekey) return "";
    const turnstile = await loadApi();
    if (!box.current) throw new Error("The form was closed");
    const settle = (done: (w: Waiting) => void) => {
      const now = waiting.current;
      waiting.current = null;
      setAsking(false);
      if (now) done(now);
    };
    const failed = () => settle((w) => w.reject(new Error("Turnstile failed")));

    return new Promise<string>((resolve, reject) => {
      waiting.current?.reject(new Error("Replaced by a newer check"));
      const timer = window.setTimeout(failed, SOLVE_MS);
      waiting.current = {
        resolve: (token) => {
          window.clearTimeout(timer);
          resolve(token);
        },
        reject: (err) => {
          window.clearTimeout(timer);
          reject(err);
        },
      };
      if (widgetId.current) {
        turnstile.reset(widgetId.current);
      } else {
        widgetId.current =
          turnstile.render(box.current as HTMLDivElement, {
            sitekey,
            action: "signin",
            execution: "execute",
            appearance: "interaction-only",
            size: "flexible",
            theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
            callback: (token: string) => settle((w) => w.resolve(token)),
            "error-callback": () => {
              failed();
              return true; // handled here; keeps Turnstile from logging it as well
            },
            "timeout-callback": failed,
            "unsupported-callback": failed,
            "before-interactive-callback": () => setAsking(true),
            "after-interactive-callback": () => setAsking(false),
          }) ?? null;
      }
      if (widgetId.current) turnstile.execute(widgetId.current);
      else failed();
    });
  }, []);

  const widget = (
    <div
      ref={attach}
      style={asking ? { minHeight: 65 } : { position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    />
  );
  return { widget, getToken };
}
