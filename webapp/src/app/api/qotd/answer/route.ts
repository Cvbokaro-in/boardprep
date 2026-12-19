import { handleQotd } from "@/functions/qotd";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = guard("ai", async (req: Request) => {
  const backendReq = await toBackendRequest(req);
  backendReq.query = { ...backendReq.query, action: "answer" };
  return toNextResponse(await handleQotd(backendReq), req);
});
