import { handleAdminDashboard } from "@/functions/adminDashboard";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  return toNextResponse(await handleAdminDashboard(await toBackendRequest(req)), req);
});
