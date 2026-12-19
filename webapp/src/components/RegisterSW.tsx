"use client";

import { useEffect } from "react";
import { CACHE_SYNC_EVENT } from "@/lib/clientCache";

/*
 * Registers the service worker (public/sw.js) for offline fallback in production.
 * In development, unregisters and purges service worker caches so code edits and unzipped changes appear immediately.
 */
export default function RegisterSW() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const reg of registrations) {
          void reg.unregister();
        }
      });
      if ("caches" in window) {
        caches.keys().then((keys) => {
          for (const key of keys) void caches.delete(key);
        });
      }
      return;
    }

    // Installing downloads the offline files (about 1 MB). Wait until the page has finished loading so it never slows the first visit.
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* service worker unavailable, client-side SWR cache still works */
      });
    };
    let timer = 0;
    const afterLoad = () => {
      timer = window.setTimeout(register, 4000);
    };
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "BOARDPREP_SWR_SYNCED") {
        window.dispatchEvent(
          new CustomEvent(CACHE_SYNC_EVENT, {
            detail: {
              key: "sw:sync",
              url: event.data.url,
              kind: event.data.kind,
              updatedAt: event.data.timestamp ?? Date.now(),
            },
          })
        );
      }
    };

    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", afterLoad);
      navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, []);
  return null;
}
