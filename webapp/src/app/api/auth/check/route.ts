import { NextResponse } from "next/server";
import { createChallenge } from "@/config/humanCheck";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** A fresh puzzle for the sign-in bot check. See config/humanCheck.ts. */
export const GET = guard("session", () => NextResponse.json(createChallenge(), { headers: { "Cache-Control": "no-store" } }));
