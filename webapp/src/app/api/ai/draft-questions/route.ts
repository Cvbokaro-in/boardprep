import { handleAiDraftQuestions } from "@/functions/aiDraft";
import { toBackendRequest, toNextResponse } from "@/lib/nextAdapter";
import { guard } from "@/lib/requestGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Reading ten pages carefully can take over a minute. */
export const maxDuration = 150;

export const POST = guard("ai", async (req: Request) => {
  return toNextResponse(await handleAiDraftQuestions(await toBackendRequest(req)), req);
}, { maxBytes: 17 * 1024 * 1024, tooBig: "Those files are too big. Send fewer pages at a time." });
