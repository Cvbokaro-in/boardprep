import { handleTutor } from "@/functions/tutor";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  return toNextResponse(await handleTutor(await toBackendRequest(req)), req);
});

export const POST = guard("ai", async (req: Request) => {
  return toNextResponse(await handleTutor(await toBackendRequest(req)), req);
}, { maxBytes: 6 * 1024 * 1024, tooBig: "That file is too big. Keep it under 4 MB." });

export const DELETE = guard("write", async (req: Request) => {
  return toNextResponse(await handleTutor(await toBackendRequest(req)), req);
});

