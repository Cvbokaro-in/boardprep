import { handleMockSubmit } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** AI marking of written answers can take longer than a normal request. */
export const maxDuration = 60;

export const POST = guard("submit", async (req: Request, context: { params: Promise<{ testId: string }> }) => {
  const { testId } = await context.params;
  return toNextResponse(await handleMockSubmit(await toBackendRequest(req), testId), req);
});
