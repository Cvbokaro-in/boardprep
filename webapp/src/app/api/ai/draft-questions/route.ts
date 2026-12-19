import { handleAiDraftQuestions } from "@/functions/aiDraft";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = guard("ai", async (req: Request) => {
  return toNextResponse(await handleAiDraftQuestions(await toBackendRequest(req)), req);
}, { maxBytes: 17 * 1024 * 1024, tooBig: "Those files are too big. Use up to 3 files of 4 MB each." });
