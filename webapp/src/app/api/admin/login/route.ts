import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  adminAttemptAllowed,
  adminKeyConfigured,
  checkAdminKey,
  clearAdminFailures,
  hasAdminSession,
  recordAdminFailure,
  signAdminToken,
} from "@/config/adminKey";
import { isDevShortcutAllowed } from "@/config/supabaseAdmin";
import { verifyHuman } from "@/config/humanCheck";
import { clientIp, clientIpAddress } from "@/lib/clientIp";
import { writeLoginAudit, type LoginAuditMethod } from "@/lib/loginAudit";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

async function auditAdminLogin(ipAddress: string, authMethod: LoginAuditMethod) {
  try {
    const error = await writeLoginAudit({
      userId: null,
      email: "Admin access key",
      role: "admin",
      ipAddress,
      authMethod,
    });
    if (error) throw new Error(error);
  } catch (error) {
    console.error("Admin login audit write failed:", error);
  }
}

/** Is there a valid admin-key session? Used to keep the signed-in screen honest. */
export const GET = guard("session", async (req: Request) => {
  return NextResponse.json(
    { admin: hasAdminSession(req.headers.get("cookie")) },
    { headers: noStore }
  );
});

/** Checks the admin key and, if it is right, starts an 8 hour admin session (an HttpOnly cookie the browser cannot read). */
export const POST = guard("adminLogin", async (req: Request) => {
  const ip = clientIp(req.headers);
  const ipAddress = clientIpAddress(req.headers);
  if (!adminAttemptAllowed(ip)) {
    return NextResponse.json({ error: "Too many wrong tries. Wait 15 minutes." }, { status: 429, headers: noStore });
  }
  const body = (await req.json().catch(() => ({}))) as {
    key?: unknown;
    demo?: unknown;
    demoRole?: unknown;
    proof?: unknown;
  };
  const human = await verifyHuman(body.proof);
  if (!human.ok) return NextResponse.json({ error: human.error }, { status: human.status, headers: noStore });

  // The 009 / 003 demo admin login is decided at run time by the server, never by a value baked
  // into the build. A deployment without BOARDPREP_DEMO_LOGIN gets a clean refusal.
  if (body.demo === true) {
    if (!isDevShortcutAllowed()) {
      return NextResponse.json(
        { error: "Demo sign-in is disabled on this server." },
        { status: 403, headers: noStore }
      );
    }
    const { token, maxAgeSeconds } = signAdminToken();
    const res = NextResponse.json({ ok: true, demo: true }, { headers: noStore });
    res.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: maxAgeSeconds,
    });
    await auditAdminLogin(ipAddress, "demo_admin");
    return res;
  }

  // The 001 / 002 demo student and teacher logins work the same way: the server is the one
  // that decides, at run time, whether this shortcut exists at all. No cookie is set here —
  // the browser just gets a yes/no, and (if yes) signs itself into a local, fake test account
  // that sends a fixed "student" / "teacher" bearer token the backend already treats as a dev
  // shortcut. A deployment without BOARDPREP_DEMO_LOGIN rejects both codes outright.
  if (body.demoRole === "student" || body.demoRole === "teacher") {
    if (!isDevShortcutAllowed()) {
      return NextResponse.json(
        { error: "Demo sign-in is disabled on this server." },
        { status: 403, headers: noStore }
      );
    }
    return NextResponse.json({ ok: true, demoRole: body.demoRole }, { headers: noStore });
  }

  if (!adminKeyConfigured()) {
    return NextResponse.json({ error: "The admin key is not set up on this server." }, { status: 503, headers: noStore });
  }
  if (!checkAdminKey(body.key)) {
    recordAdminFailure(ip);
    return NextResponse.json({ error: "That admin key is not right." }, { status: 401, headers: noStore });
  }
  clearAdminFailures(ip);
  const { token, maxAgeSeconds } = signAdminToken();
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  res.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: maxAgeSeconds });
  await auditAdminLogin(ipAddress, "admin_key");
  return res;
}, { maxBytes: 8 * 1024 });

/** Ends the admin session. */
export const DELETE = guard("session", async () => {
  const res = NextResponse.json({ ok: true }, { headers: noStore });
  res.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
});
