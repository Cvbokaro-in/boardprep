import { handleRevisionView } from "@/functions/revision";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = guard("write", async (req: Request) => {
  return toNextResponse(await handleRevisionView(await toBackendRequest(req)), req);
});
