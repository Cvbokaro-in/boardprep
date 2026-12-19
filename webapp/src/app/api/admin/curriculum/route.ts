import { handleAdminCurriculum } from "@/functions/adminCurriculum";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = guard("read", async (req: Request) => {
  return toNextResponse(await handleAdminCurriculum(await toBackendRequest(req)), req);
});

export const POST = guard("write", async (req: Request) => {
  return toNextResponse(await handleAdminCurriculum(await toBackendRequest(req)), req);
});

export const PUT = guard("write", async (req: Request) => {
  return toNextResponse(await handleAdminCurriculum(await toBackendRequest(req)), req);
});

export const PATCH = guard("write", async (req: Request) => {
  return toNextResponse(await handleAdminCurriculum(await toBackendRequest(req)), req);
});

export const DELETE = guard("write", async (req: Request) => {
  return toNextResponse(await handleAdminCurriculum(await toBackendRequest(req)), req);
});
