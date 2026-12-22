import { handleMockSession } from "@/functions/mockSession";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = guard("autosave", async (req: Request) => {
  return toNextResponse(await handleMockSession(await toBackendRequest(req)), req);
});
