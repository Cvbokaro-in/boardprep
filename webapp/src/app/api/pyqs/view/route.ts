import { handlePaperView } from "@/functions/pyqs";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = guard("write", async (req: Request) => {
  return toNextResponse(await handlePaperView(await toBackendRequest(req)), req);
});
