import "./rootEnv";

/*
 * Cloudflare Turnstile, checked on the server only. A token works once and for five minutes, and Cloudflare enforces both.
 * Without a secret key the check is skipped for local work (development, or the local demo flag the start scripts set). On a
 * deployed site a missing key refuses sign-in instead of quietly leaving the form open to bots.
 */
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 6_000;

/** The widget (components/Turnstile.tsx) labels its tokens with this, so a token from another form on the same site key is refused. */
const ACTION = "signin";
export type TurnstileResult = { ok: true } | { ok: false; status: number; error: string };

const isLocal = () => process.env.NODE_ENV !== "production" || process.env.BOARDPREP_DEMO_LOGIN === "1";

export async function verifyTurnstile(token: unknown, ip: string): Promise<TurnstileResult> {
  const secret = (process.env.TURNSTILE_SECRET_KEY ?? "").trim();
  if (!secret) {
    if (isLocal()) return { ok: true };
    console.error("[turnstile] TURNSTILE_SECRET_KEY is not set, so sign-in is refused. See .env.example.");
    return { ok: false, status: 503, error: "Sign-in is not fully set up on this server. Please tell the person who manages it." };
  }
  if (typeof token !== "string" || !token || token.length > 2048) {
    return { ok: false, status: 403, error: "The security check did not finish. Reload the page and try again." };
  }
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (!ip.includes("/") && ip !== "unknown") body.set("remoteip", ip);
    const res = await fetch(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const result = (await res.json()) as { success?: boolean; action?: string; "error-codes"?: string[] };
    // Cloudflare's published test keys answer with action "test" or none at all.
    const wrongAction = result.action && result.action !== "test" && result.action !== ACTION;
    if (result.success === true && !wrongAction) return { ok: true };
    if (result["error-codes"]?.some((code) => code.includes("secret"))) {
      console.error("[turnstile] Cloudflare rejected TURNSTILE_SECRET_KEY.");
    }
    return { ok: false, status: 403, error: "The security check failed. Reload the page and try again." };
  } catch {
    return { ok: false, status: 503, error: "We could not run the security check. Try again in a moment." };
  }
}
