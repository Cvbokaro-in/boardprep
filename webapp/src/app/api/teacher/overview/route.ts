import { handleTeacherOverview } from "@/functions/teacherOverview";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  return toNextResponse(await handleTeacherOverview(await toBackendRequest(req)), req);
});
