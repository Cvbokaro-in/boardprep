import { handleAdminTeacherClasses } from "@/functions/adminTeacherClasses";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(req: Request) {
  return toNextResponse(await handleAdminTeacherClasses(await toBackendRequest(req)), req);
}
export const GET = guard("read", handle);
export const PUT = guard("write", handle);
