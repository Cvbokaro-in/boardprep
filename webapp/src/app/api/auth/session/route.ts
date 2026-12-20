import { NextResponse } from "next/server";
import { clearTokens, describeToken, readTokens, renewTokens, revoke, tokenIsGood, writeTokens } from "@/config/sessionCookie";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const signedOut = () => {
  const res = reply({ session: null });
  clearTokens(res);
  return res;
};
const session = (accessToken: string) => {
  const about = describeToken(accessToken);
  return about && { accessToken, ...about };
};
const isToken = (value: unknown): value is string => typeof value === "string" && value.length >= 8 && value.length <= 8_000 && !/\s/.test(value);
const unreachable = (err: unknown) => {
  console.error("[auth/session]", err instanceof Error ? err.message : err);
  return reply({ error: "The sign-in service did not answer. Please try again." }, 503);
};

/** Only this site's own pages may use this route: not other websites, and not other subdomains. */
function fromElsewhere(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site !== "same-origin";
  // Older browsers do not send Sec-Fetch-Site, but do send Origin with a POST or DELETE.
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== (req.headers.get("host") ?? new URL(req.url).host);
  } catch {
    return true;
  }
}
const forbidden = () => reply({ error: "This request came from another website." }, 403);

/** The current access token for this site's own pages, renewed when it is about to run out (or when `?renew=1` asks for it). */
export const GET = guard("session", async (req: Request) => {
  if (fromElsewhere(req)) return forbidden();
  const { access, refresh } = readTokens(req.headers.get("cookie"));
  if (!refresh) return reply({ session: null });

  const current = access && session(access);
  const renew = new URL(req.url).searchParams.get("renew") === "1";
  if (current && !renew && current.expiresAt * 1000 > Date.now() + 90_000) return reply({ session: current });
  try {
    const tokens = await renewTokens(refresh);
    if (tokens === "ended") return signedOut();
    const res = reply({ session: session(tokens.access_token) });
    writeTokens(res, tokens);
    return res;
  } catch (err) {
    return unreachable(err);
  }
});

/** Right after a sign-in: keeps the tokens in HttpOnly cookies. Also moves over a sign-in an older version left in localStorage. */
export const POST = guard(
  "session",
  async (req: Request) => {
    if (fromElsewhere(req)) return forbidden();
    // A plain HTML form cannot send JSON, so this also stops a form posted from elsewhere.
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return reply({ error: "Send JSON." }, 415);
    const body = (await req.json().catch(() => ({}))) as { access_token?: unknown; refresh_token?: unknown };
    if (!isToken(body.access_token) || !isToken(body.refresh_token)) return reply({ error: "Sign in first." }, 400);
    try {
      let tokens = { access_token: body.access_token, refresh_token: body.refresh_token };
      if (!(await tokenIsGood(tokens.access_token))) {
        const renewed = await renewTokens(tokens.refresh_token);
        if (renewed === "ended") return reply({ error: "Your sign-in has expired. Please sign in again." }, 401);
        tokens = renewed;
      }
      const res = reply({ session: session(tokens.access_token) });
      writeTokens(res, tokens);
      return res;
    } catch (err) {
      return unreachable(err);
    }
  },
  { maxBytes: 20 * 1024 }
);

/** Sign out: forget the cookies, and end the sign-in at Supabase. */
export const DELETE = guard("session", async (req: Request) => {
  if (fromElsewhere(req)) return forbidden();
  const { access, refresh } = readTokens(req.headers.get("cookie"));
  try {
    const about = describeToken(access);
    if (access && about && about.expiresAt * 1000 > Date.now()) await revoke(access);
    else if (refresh) {
      const tokens = await renewTokens(refresh);
      if (tokens !== "ended") await revoke(tokens.access_token);
    }
  } catch (err) {
    console.error("[auth/session] could not end the sign-in at Supabase:", err instanceof Error ? err.message : err);
  }
  return signedOut();
});
