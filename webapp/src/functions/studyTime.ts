import { awardXp } from "../services/xpService";
import { touchSession } from "../services/flagService";
import "server-only";
import {
  backendSupabaseConfigured,
  bearerToken,
  getSupabaseAdmin,
  HttpError,
  verifyStudentToken,
} from "../config/supabaseAdmin";
import { ok, fail, toResponse, type BackendRequest, type BackendResponse } from "./http";

/*
 * Time on the platform. The student's open page reports the seconds it was really in use (tab visible, recent
 * touch or key), a little at a time. A day counts toward the streak once it reaches STREAK_GOAL_SECONDS.
 * The server never trusts the number it is sent: it adds at most the time that really passed since the last report.
 */
export const STREAK_GOAL_SECONDS = 15 * 60;
const TIME_XP_BLOCK = 10 * 60;
const MAX_PER_REPORT = 90;
const FIRST_REPORT_MAX = 60;
const DAY_CAP = 6 * 60 * 60;
const SLACK_SECONDS = 5;
const IST_OFFSET = 5.5 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const istToday = (now = Date.now()) => new Date(now + IST_OFFSET).toISOString().slice(0, 10);

/** How many of the reported seconds to accept. */
export function acceptedSeconds(reported: number, secondsSinceLast: number | null, alreadyToday: number): number {
  const asked = Math.max(0, Math.min(Math.floor(reported), MAX_PER_REPORT));
  const real = secondsSinceLast === null ? FIRST_REPORT_MAX : Math.max(0, Math.floor(secondsSinceLast) + SLACK_SECONDS);
  return Math.max(0, Math.min(asked, real, DAY_CAP - alreadyToday));
}

export const STUDY_AREAS = ["dashboard", "mock_test", "revision", "books", "pyqs", "doubts", "ai_chat", "results", "profile", "other"] as const;

/** Splits the seconds the server accepted over the areas the page said it spent them in. Best effort: the table may not exist yet. */
async function saveAreaSeconds(
  db: ReturnType<typeof getSupabaseAdmin>,
  studentId: string,
  day: string,
  areas: unknown,
  reported: number,
  accepted: number
): Promise<void> {
  try {
    const given = areas && typeof areas === "object" ? (areas as Record<string, unknown>) : {};
    const list = STUDY_AREAS.map((a) => [a, Math.max(0, Number(given[a]) || 0)] as const).filter(([, s]) => s > 0);
    const sum = list.reduce((t, [, s]) => t + s, 0);
    const share = list.length > 0 && sum > 0 ? list : ([["other", 1]] as const);
    const total = share.reduce((t, [, s]) => t + s, 0);
    for (const [area, secs] of share) {
      const part = Math.round((secs / total) * accepted);
      if (part <= 0) continue;
      const { data } = await db.from("study_time_by_area").select("seconds").eq("student_id", studentId).eq("activity_date", day).eq("area", area).maybeSingle();
      await db
        .from("study_time_by_area")
        .upsert({ student_id: studentId, activity_date: day, area, seconds: Math.min((data?.seconds ?? 0) + part, 21600), updated_at: new Date().toISOString() }, { onConflict: "student_id,activity_date,area" });
    }
  } catch {
    /* table not set up yet */
  }
}

export async function handleStudyTime(req: BackendRequest): Promise<BackendResponse> {
  try {
    if (req.method.toUpperCase() !== "POST") return fail(405, "Method not allowed.");
    const user = await verifyStudentToken(bearerToken(req.headers["authorization"]));
    if (user.role !== "student" || !UUID.test(user.userId) || !backendSupabaseConfigured) {
      return ok({ todaySeconds: 0, goalSeconds: STREAK_GOAL_SECONDS });
    }
    const body = (req.body ?? {}) as { seconds?: unknown; areas?: unknown };
    const reported = Number(body.seconds);
    if (!Number.isFinite(reported) || reported <= 0) return fail(400, "Send the seconds you spent.");

    const db = getSupabaseAdmin();
    const today = istToday();
    const { data: row, error } = await db
      .from("study_time")
      .select("seconds, updated_at")
      .eq("student_id", user.userId)
      .eq("activity_date", today)
      .maybeSingle();
    if (error) throw new HttpError(503, "Study time is not set up yet.");

    const already = row?.seconds ?? 0;
    const since = row?.updated_at ? (Date.now() - Date.parse(row.updated_at)) / 1000 : null;
    const add = acceptedSeconds(reported, since, already);
    const total = already + add;
    if (add > 0) {
      const { error: upErr } = await db
        .from("study_time")
        .upsert({ student_id: user.userId, activity_date: today, seconds: total, updated_at: new Date().toISOString() }, { onConflict: "student_id,activity_date" });
      if (upErr) throw new HttpError(500, "Could not save study time.");
    }
    if (add > 0) await saveAreaSeconds(db, user.userId, today, body.areas, reported, add);
    await touchSession(user.userId);
    // Time XP: 1 XP for every full 10 minutes of study, once each (the key is the day and the block number).
    for (let b = Math.floor(already / TIME_XP_BLOCK) + 1; b <= Math.floor(total / TIME_XP_BLOCK); b++) await awardXp(user.userId, "time", `${today}:${b}`, 1, { seconds: TIME_XP_BLOCK });
    // Reaching the daily goal earns streak XP, once per day.
    const xp = already < STREAK_GOAL_SECONDS && total >= STREAK_GOAL_SECONDS ? await awardXp(user.userId, "streak", today, 5, { seconds: total, detail: { date: today } }) : 0;
    return ok({ todaySeconds: total, goalSeconds: STREAK_GOAL_SECONDS, xp });
  } catch (err) {
    return toResponse(err);
  }
}
