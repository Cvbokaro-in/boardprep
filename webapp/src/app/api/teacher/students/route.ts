import { handleTeacherStudents } from "@/functions/suspension";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  return toNextResponse(await handleTeacherStudents(await toBackendRequest(req)), req);
});
