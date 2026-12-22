import { NextResponse } from "next/server";
import { startServerSyncDaemon } from "@/lib/serverWarmup";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("session", async () => {
  startServerSyncDaemon();
  return NextResponse.json({ ok: true, service: "boardprep-unified" });
});
