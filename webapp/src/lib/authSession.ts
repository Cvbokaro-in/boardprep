/*
 * The signed-in person's access token, in memory only. The server keeps the long-lived part in HttpOnly cookies
 * (config/sessionCookie.ts) and gives this page a token that lasts an hour at most. Nothing here is ever written to storage.
 */
export type AuthSession = { accessToken: string; expiresAt: number; user: { id: string; email: string } };

const URL_PATH = "/api/auth/session";
let current: AuthSession | null = null;
/** True once the server has said who is signed in, so "nobody" is not asked again on every call. */
let known = false;
let renewNext = false;
let inFlight: Promise<AuthSession | null | undefined> | null = null;
/** Goes up on every sign-in and sign-out, so a slow answer from before cannot undo it. */
let version = 0;

const usable = (s: AuthSession | null) => Boolean(s && s.expiresAt * 1000 > Date.now() + 60_000);

async function call(method: "GET" | "POST", path = URL_PATH, body?: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, json: (await res.json().catch(() => ({}))) as { session?: AuthSession | null } };
  } finally {
    clearTimeout(timer);
  }
}

/** Versions before December 2026 left the whole sign-in in localStorage. Hand it to the server once, then remove it. */
async function moveOldSignIn() {
  const keys = Object.keys(localStorage).filter((k) => /^sb-.+-auth-token(?:\.\d+)?$/.test(k));
  for (const key of keys) {
    try {
      const old = JSON.parse(localStorage.getItem(key) ?? "null");
      if (old?.access_token && old?.refresh_token) {
        const { status } = await call("POST", URL_PATH, { access_token: old.access_token, refresh_token: old.refresh_token });
        if (status >= 500 || status === 429) return; // keep it and try again next time
      }
    } catch (err) {
      if (!(err instanceof SyntaxError)) return; // offline: try again next time
    }
    localStorage.removeItem(key);
  }
}

/**
 * Who is signed in: the session, `null` for nobody, or `undefined` when the server could not be asked.
 * `ask` checks with the server even if it said "nobody" before (another tab may have signed in).
 */
export function getAuthSession({ ask = false } = {}): Promise<AuthSession | null | undefined> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!renewNext && (usable(current) || (known && !current && !ask))) return Promise.resolve(current);
  inFlight ??= (async () => {
    const started = version;
    const renew = renewNext;
    renewNext = false;
    try {
      await moveOldSignIn().catch(() => undefined);
      const { status, json } = await call("GET", renew ? `${URL_PATH}?renew=1` : URL_PATH);
      if (started !== version) return current;
      if (status !== 200) return usable(current) ? current : undefined;
      current = json.session ?? null;
      known = true;
      return current;
    } catch {
      return usable(current) ? current : undefined;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** Use a session that was just created. The page works at once; the server then keeps it for the next visit. */
export function adoptSession(s: { access_token: string; refresh_token: string; expires_at?: number; expires_in?: number; user: { id: string; email?: string } }) {
  version++;
  current = {
    accessToken: s.access_token,
    expiresAt: s.expires_at ?? Math.floor(Date.now() / 1000) + (s.expires_in ?? 3600),
    user: { id: s.user.id, email: s.user.email ?? "" },
  };
  known = true;
}

/** Puts the session in the HttpOnly cookies. False when the server could not do it. */
export async function keepSession(s: { access_token: string; refresh_token: string }): Promise<boolean> {
  try {
    return (await call("POST", URL_PATH, { access_token: s.access_token, refresh_token: s.refresh_token })).status === 200;
  } catch {
    return false;
  }
}

/** The next request gets a new token from the server, for example after one was refused. */
export function renewAccessToken() {
  renewNext = true;
}

const listeners = new Set<() => void>();
const channel = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel("boardprep-auth") : null;
const forget = () => {
  version++;
  current = null;
  known = false;
  listeners.forEach((fn) => fn());
};
channel?.addEventListener("message", (e) => e.data === "signed-out" && forget());

/** Runs when the person signs out, in this tab or another. Returns a function that stops listening. */
export function onSignedOut(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export async function endAuthSession() {
  forget();
  known = true;
  channel?.postMessage("signed-out");
  for (const key of Object.keys(localStorage)) if (/^sb-.+-auth-token/.test(key)) localStorage.removeItem(key);
  await fetch(URL_PATH, { method: "DELETE", credentials: "same-origin", keepalive: true }).catch(() => undefined);
}
