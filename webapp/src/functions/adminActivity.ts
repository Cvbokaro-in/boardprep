import "server-only";
import { backendSupabaseConfigured, getSupabaseAdmin, HttpError } from "../config/supabaseAdmin";
import { requireAdminAccess } from "./adminUsers";
import { asObject, fail, ok, requireId, toResponse, type BackendRequest, type BackendResponse } from "./http";

export type Visit = { studentId?: string; start: string; seconds: number; screens: { screen: string; seconds: number }[] };
export type RecentVisit = Visit & { studentId: string; name: string; role: "student" | "teacher" | "admin"; classLevel: number | null };
export type AiFlag = {
  id: string;
  name: string;
  classLevel: number;
  reason: "off_study" | "unsafe" | "other_language";
  message: string;
  createdAt: string;
};

type LogRow = { student_id?: string; visit_start: string; screen: string; seconds: number };

/** Groups rows (already in the order they happened) into visits, newest visit first. */
export function toVisits(rows: LogRow[]): Visit[] {
  const visits = new Map<string, Visit>();
  for (const r of rows) {
    // Two students can come online in the same instant, so a visit is keyed by both.
    const key = `${r.student_id ?? ""} ${r.visit_start}`;
    const v = visits.get(key) ?? { studentId: r.student_id, start: r.visit_start, seconds: 0, screens: [] };
    v.seconds += r.seconds;
    v.screens.push({ screen: r.screen, seconds: r.seconds });
    visits.set(key, v);
  }
  return [...visits.values()].sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
}

const notSetUp = () => new HttpError(503, "Run the database migration activity_and_flags.sql first.");

/**
 * /api/admin/activity (admins only).
 * GET ?studentId= returns that person's recent visits. GET ?recent=1 returns everyone's.
 * GET on its own returns the flags not yet reviewed.
 * PATCH { id } marks one flag reviewed.
 */
export async function handleAdminActivity(req: BackendRequest): Promise<BackendResponse> {
  try {
    await requireAdminAccess(req);
    const studentId = req.query?.studentId;

    if (req.method === "PATCH") {
      const id = requireId(asObject(req.body).id);
      if (backendSupabaseConfigured) {
        const { error } = await getSupabaseAdmin().from("ai_flags").update({ reviewed_at: new Date().toISOString() }).eq("id", id);
        if (error) throw notSetUp();
      }
      return ok({ ok: true });
    }
    if (req.method !== "GET") return fail(405, "Method not allowed.");

    if (studentId) {
      if (!backendSupabaseConfigured) return ok({ visits: [] });
      // shortcut: the newest 500 screen rows (a few weeks for a busy student); add paging if older visits are needed.
      const { data, error } = await getSupabaseAdmin()
        .from("activity_log")
        .select("visit_start, screen, seconds")
        .eq("student_id", requireId(studentId, "studentId"))
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw notSetUp();
      return ok({ visits: toVisits((data ?? []).reverse()) });
    }

    if (req.query?.recent) {
      if (!backendSupabaseConfigured) return ok({ visits: [] });
      const db = getSupabaseAdmin();
      // shortcut: the newest 1000 screen rows across everyone; add a date filter if a day outgrows it.
      const { data, error } = await db
        .from("activity_log")
        .select("student_id, visit_start, screen, seconds")
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw notSetUp();
      const visits = toVisits((data ?? []).reverse());
      const ids = [...new Set(visits.map((v) => v.studentId as string))];
      const people = new Map<string, { full_name: string | null; class_level: number | null; role: RecentVisit["role"] | null }>();
      for (let i = 0; i < ids.length; i += 200) {
        const { data: chunk } = await db.from("profiles").select("id, full_name, class_level, role").in("id", ids.slice(i, i + 200));
        for (const p of chunk ?? []) people.set(p.id as string, p);
      }
      return ok({
        visits: visits.map((v) => {
          const person = people.get(v.studentId as string);
          const role = person?.role ?? "student";
          return { ...v, name: person?.full_name || "Unknown", role, classLevel: role === "student" ? person?.class_level ?? null : null };
        }),
      });
    }

    if (!backendSupabaseConfigured) return ok({ flags: [], total: 0 });
    const db = getSupabaseAdmin();
    const { data, error, count } = await db
      .from("ai_flags")
      .select("id, student_id, class_level, reason, message, created_at", { count: "exact" })
      .is("reviewed_at", null)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw notSetUp();
    const ids = [...new Set((data ?? []).map((r) => r.student_id as string))];
    const { data: people } = ids.length ? await db.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
    const names = new Map((people ?? []).map((p) => [p.id as string, p.full_name as string | null]));
    const flags: AiFlag[] = (data ?? []).map((r) => ({
      id: r.id,
      name: names.get(r.student_id) || "Student",
      classLevel: r.class_level,
      reason: r.reason,
      message: r.message,
      createdAt: r.created_at,
    }));
    return ok({ flags, total: count ?? flags.length });
  } catch (err) {
    return toResponse(err);
  }
}
