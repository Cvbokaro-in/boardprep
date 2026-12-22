import { awardXp } from "../services/xpService";
import { istToday } from "./studyTime";
import "server-only";
import { recordStudyActivity } from "../services/activityService";
import { bearerToken, verifyStudentToken } from "../config/supabaseAdmin";
import { HttpError } from "../config/supabaseAdmin";
import { listPapers, PyqService } from "../services/pyqService";
import { asObject, fail, ok, okPrivateRead, requireId, requireSignedIn, toResponse, type BackendRequest, type BackendResponse } from "./http";

/** GET /api/pyqs: the list of papers. Storage keys stay server-side; open a paper by id. */
export async function handlePapers(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method !== "GET") return fail(405, "Method not allowed.");
    await requireSignedIn(req);
    const papers = (await listPapers()).map(({ storagePath, ...paper }) => paper);
    return okPrivateRead({ papers });
  } catch (err) {
    return toResponse(err);
  }
}

/** POST /api/pyqs/view with { paperId }: a short-lived link to open one paper. Needs a signed-in student. */
export async function handlePaperView(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method !== "POST") return fail(405, "Method not allowed.");
    const token = bearerToken(req.headers["authorization"]);
    if (!token) throw new HttpError(401, "Sign in to open papers.");
    const { paperId } = asObject(req.body);
    const id = requireId(paperId, "paper id");
    const signed = await PyqService.getSignedPaperUrl(token, id);
    const viewer = await verifyStudentToken(token);
    await recordStudyActivity(viewer.userId, "paper", id);
    const xp = await awardXp(viewer.userId, "paper", `${id}:${istToday()}`, 2, { detail: { paperId: id } });
    return ok({ ...signed, xp });
  } catch (err) {
    return toResponse(err);
  }
}
