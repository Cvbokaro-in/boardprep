import { NextResponse } from "next/server";
import { verifyTurnstile } from "@/config/turnstile";
import { clientIp } from "@/lib/clientIp";
import { hashKey, rateLimit } from "@/lib/rateLimit";
import { guard, tooMany } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PER_EMAIL = 5;
const WINDOW_SEC = 10 * 60;

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status, headers: noStore });

/*
 * The gate in front of sign-in. Supabase Auth sends and checks the codes, straight from the browser; the app asks here first, before
 * requesting a code ("request") and before trying one ("verify"). Bots are turned away by Turnstile, then each email gets
 * 5 requests and 5 tries per 10 minutes. The code itself is never sent here.
 * Someone can skip this site and call Supabase directly, so Supabase's own CAPTCHA setting must be on too: docs/security.md.
 */
export const POST = guard(
  "auth",
  async (req) => {
    const body = (await req.json().catch(() => ({}))) as { step?: unknown; email?: unknown; token?: unknown };
    const step = body.step === "request" || body.step === "verify" ? body.step : null;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!step) return refuse(400, "Unknown sign-in step.");
    if (email.length > 254 || !EMAIL.test(email)) return refuse(400, "Enter a valid email address, like name@school.com.");

    // Turnstile first: otherwise a script could use up someone else's five tries.
    const human = await verifyTurnstile(body.token, clientIp(req.headers));
    if (!human.ok) return refuse(human.status, human.error);

    const limited = await rateLimit(`otp:${step}:${hashKey(email)}`, PER_EMAIL, WINDOW_SEC);
    if (!limited.ok) return tooMany(limited);
    return NextResponse.json({ ok: true }, { headers: noStore });
  },
  { maxBytes: 8 * 1024 }
);
