import { handleSuspension } from "@/functions/suspension";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("session", async (req: Request) => {
  return toNextResponse(await handleSuspension(await toBackendRequest(req)), req);
});
export const POST = guard("write", async (req: Request) => {
  return toNextResponse(await handleSuspension(await toBackendRequest(req)), req);
});
