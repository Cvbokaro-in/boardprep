import { handleMockSubmit } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = guard("ai", async (req: Request, context: { params: Promise<{ testId: string }> }) => {
  const { testId } = await context.params;
  return toNextResponse(await handleMockSubmit(await toBackendRequest(req), testId), req);
});
