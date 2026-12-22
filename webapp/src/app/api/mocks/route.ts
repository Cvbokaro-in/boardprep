import { handleMocks } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  return toNextResponse(await handleMocks(await toBackendRequest(req)), req);
});

export const POST = guard("write", async (req: Request) => {
  return toNextResponse(await handleMocks(await toBackendRequest(req)), req);
}, { maxBytes: 4 * 1024 * 1024 });
