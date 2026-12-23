import { handleActivityLog } from "@/functions/activityLog";
import { guard } from "@/lib/requestGuard";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  return toNextResponse(await handleActivityLog(await toBackendRequest(req)), req);
});
