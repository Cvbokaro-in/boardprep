import { handleResults } from "@/functions/mocks";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const run = async (req: Request) => toNextResponse(await handleResults(await toBackendRequest(req)), req);

export const GET = guard("read", run);
export const POST = guard("write", run);
