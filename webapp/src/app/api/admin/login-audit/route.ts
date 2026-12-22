import { NextResponse } from "next/server";
import { getSupabaseAdmin, HttpError } from "@/config/supabaseAdmin";
import { requireAdminAccess } from "@/functions/adminUsers";
import { toBackendRequest } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  try {
    await requireAdminAccess(await toBackendRequest(req));
    const { data, error } = await getSupabaseAdmin()
      .from("login_audit")
      .select("id, email, role, ip_address, auth_method, logged_at")
      .order("logged_at", { ascending: false })
      .limit(500);
    if (error) throw new HttpError(500, "Could not load the login log.");
    return NextResponse.json(
      { entries: data ?? [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    if (status >= 500) console.error("Login audit read failed:", error);
    return NextResponse.json(
      { error: status === 500 ? "Could not load the login log. Check that the login-audit migration has been applied." : error instanceof Error ? error.message : "Admin access is required." },
      { status, headers: { "Cache-Control": "no-store" } }
    );
  }
});
