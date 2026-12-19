import { handleMockById } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request, context: { params: Promise<{ testId: string }> }) => {
  const { testId } = await context.params;
  return toNextResponse(await handleMockById(await toBackendRequest(req), testId), req);
});

export const DELETE = guard("write", async (req: Request, context: { params: Promise<{ testId: string }> }) => {
  const { testId } = await context.params;
  return toNextResponse(await handleMockById(await toBackendRequest(req), testId), req);
});
