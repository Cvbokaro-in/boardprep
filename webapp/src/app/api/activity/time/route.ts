import { handleStudyTime } from "@/functions/studyTime";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = guard("autosave", async (req: Request) => {
  return toNextResponse(await handleStudyTime(await toBackendRequest(req)), req);
});
