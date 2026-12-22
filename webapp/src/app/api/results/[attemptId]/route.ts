import { handleResultById } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request, context: { params: Promise<{ attemptId: string }> }) => {
  const { attemptId } = await context.params;
  return toNextResponse(await handleResultById(await toBackendRequest(req), attemptId), req);
});
