import { NextResponse } from "next/server";
import { bearerToken, HttpError, verifyStudentToken, getSupabaseAdmin } from "@/config/supabaseAdmin";
import { clientIpAddress } from "@/lib/clientIp";
import { writeLoginAudit } from "@/lib/loginAudit";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const POST = guard("write", async (req: Request) => {
  try {
    const token = bearerToken(req.headers.get("authorization"));
    const user = await verifyStudentToken(token);
    if (!UUID.test(user.userId)) {
      return NextResponse.json({ error: "Not a real account." }, { status: 400, headers: noStore });
    }

    const { data: profile, error: profileError } = await getSupabaseAdmin()
      .from("profiles")
      .select("email")
      .eq("id", user.userId)
      .maybeSingle();
    if (profileError) throw new HttpError(500, "Could not read the signed-in account.");

    const error = await writeLoginAudit({
      userId: user.userId,
      email: profile?.email || "unknown",
      role: user.role,
      ipAddress: clientIpAddress(req.headers),
      authMethod: "email_otp",
    });
    if (error) throw new HttpError(500, "Could not record this sign-in.");
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    if (status >= 500) console.error("Login audit write failed:", error);
    return NextResponse.json(
      { error: status === 401 ? "Sign in first." : "Could not record this sign-in." },
      { status, headers: noStore }
    );
  }
}, { maxBytes: 1024 });
