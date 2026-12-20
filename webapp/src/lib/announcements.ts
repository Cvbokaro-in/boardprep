import { apiCall, getAccessToken, SAVE_UNCONFIRMED } from "./apiAuth";
import { invalidateClientCache, swrFetch } from "./clientCache";

export type AnnouncementPriority = "low" | "normal" | "urgent";

export type Announcement = {
  id: string;
  title: string;
  content: string;
  targetClasses: string[];
  authorId: string;
  authorName: string;
  authorRole?: "student" | "teacher" | "admin" | null;
  priority: AnnouncementPriority;
  isActive: boolean;
  isPinned: boolean;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementInput = {
  title: string;
  content: string;
  targetClasses?: string[];
  priority?: AnnouncementPriority;
  isActive?: boolean;
  isPinned?: boolean;
  expiresAt?: string | null;
  authorName?: string;
};

type ListResponse = {
  announcements: Announcement[];
  announcement?: Announcement;
};

const LOCAL_ANNOUNCEMENTS_KEY = "boardprep.announcements.v1";
export const ANNOUNCEMENTS_SYNC_EVENT = "boardprep:announcements-sync";

function parseStrictBoolean(val: unknown, fallback = false): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    if (s === "true" || s === "1" || s === "yes") return true;
    if (s === "false" || s === "0" || s === "no" || s === "") return false;
  }
  if (typeof val === "number") return val !== 0;
  return fallback;
}

function normalizeTargetClasses(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const cleaned = raw.map((c) => String(c).trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ["all"];
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return ["all"];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.map((c) => String(c).trim()).filter(Boolean);
          return cleaned.length > 0 ? cleaned : ["all"];
        }
      } catch {}
    }
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      const inner = trimmed.slice(1, -1);
      const parts = inner.split(",").map((s) => s.replace(/^["']|["']$/g, "").trim()).filter(Boolean);
      return parts.length > 0 ? parts : ["all"];
    }
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return ["all"];
}

function normalizeAnnouncementItem(item: any): Announcement {
  const rawActive = item.isActive !== undefined ? item.isActive : item.is_active;
  const rawPinned = item.isPinned !== undefined ? item.isPinned : item.is_pinned;
  const createdAt = item.createdAt ?? item.created_at ?? new Date().toISOString();
  return {
    ...item,
    id: String(item.id),
    title: String(item.title ?? ""),
    content: String(item.content ?? ""),
    targetClasses: normalizeTargetClasses(item.targetClasses ?? item.target_classes),
    authorId: String(item.authorId ?? item.author_id ?? "teacher"),
    authorName: String(item.authorName ?? item.author_name ?? "Teacher"),
    priority: item.priority === "urgent" || item.priority === "low" ? item.priority : "normal",
    isActive: parseStrictBoolean(rawActive, true),
    isPinned: parseStrictBoolean(rawPinned, false),
    expiresAt: item.expiresAt ?? item.expires_at ?? null,
    createdAt,
    updatedAt: item.updatedAt ?? item.updated_at ?? createdAt,
  };
}

function sortAnnouncements(list: Announcement[]): Announcement[] {
  return [...list].sort((a, b) => {
    const aPin = parseStrictBoolean(a.isPinned, false);
    const bPin = parseStrictBoolean(b.isPinned, false);
    if (aPin !== bPin) return aPin ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function matchesClassFilter(targetClasses: string[], classLevel?: number | string): boolean {
  if (!classLevel || classLevel === "all") return true;
  const classes = normalizeTargetClasses(targetClasses).map((c) => c.toLowerCase());
  if (classes.length === 0 || classes.includes("all")) return true;
  const targetStr = String(classLevel).toLowerCase().trim();
  const numericMatch = targetStr.match(/10|12/);
  const baseClass = numericMatch ? numericMatch[0] : targetStr;
  return classes.some(
    (c) =>
      c === targetStr ||
      c === baseClass ||
      c.startsWith(baseClass) ||
      c.includes(`class ${baseClass}`) ||
      c.includes(`class-${baseClass}`)
  );
}

export function loadLocalAnnouncements(): Announcement[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_ANNOUNCEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortAnnouncements(parsed.map(normalizeAnnouncementItem));
  } catch {
    return [];
  }
}

export function saveLocalAnnouncements(
  items: Announcement[],
  invalidate = true,
  emitEvent = invalidate
) {
  if (typeof window === "undefined") return;
  try {
    const sorted = sortAnnouncements(items.map(normalizeAnnouncementItem));
    localStorage.setItem(LOCAL_ANNOUNCEMENTS_KEY, JSON.stringify(sorted));
    if (invalidate) {
      invalidateClientCache("announcements:", "api:/api/announcements");
    }
    // Only broadcast on real mutations (create/update/delete); broadcasting on read-syncs
    // caused listeners like StudentAnnouncements to re-fetch in a repeated loop.
    if (emitEvent) {
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT, { detail: sorted }));
    }
  } catch {
    // ignore storage quota errors
  }
}

const fromServer = (list: Announcement[]) => sortAnnouncements(list.map(normalizeAnnouncementItem));

/** Load active announcements for student view (filtered by class level) */
export async function loadStudentAnnouncements(
  classLevel?: number | string,
  onUpdate?: (list: Announcement[]) => void
): Promise<Announcement[]> {
  const cacheKey = `announcements:student:${classLevel ?? "all"}`;
  return swrFetch<Announcement[]>(
    cacheKey,
    async () => loadStudentAnnouncementsUncached(classLevel),
    {
      ttlMs: 150 * 1000,
      onUpdate,
    }
  );
}

async function loadStudentAnnouncementsUncached(classLevel?: number | string): Promise<Announcement[]> {
  let combined: Announcement[] | null = null;

  try {
    const token = await getAccessToken();
    const url = classLevel ? `/api/announcements?class=${encodeURIComponent(classLevel)}` : "/api/announcements";
    const res = await apiCall<ListResponse>(url, token, { forceNetwork: true });
    if (res && Array.isArray(res.announcements)) {
      // Replace the saved copy, never add to it: a notice the server no longer sends was deleted or switched off.
      combined = fromServer(res.announcements);
      saveLocalAnnouncements(combined, false);
    }
  } catch {
    // The saved copy below is shown instead
  }
  combined ??= loadLocalAnnouncements();

  const nowMs = Date.now();
  return combined.filter((item) => {
    if (!item.isActive) return false;
    if (item.expiresAt) {
      const expMs = new Date(item.expiresAt).getTime();
      if (!Number.isNaN(expMs) && expMs <= nowMs) return false;
    }
    return matchesClassFilter(item.targetClasses, classLevel);
  });
}

/** Load all announcements for teacher/admin management view */
export async function loadAllAnnouncements(
  onUpdate?: (list: Announcement[]) => void,
  forceNetwork = false
): Promise<Announcement[]> {
  return swrFetch<Announcement[]>(
    "announcements:all",
    loadAllAnnouncementsUncached,
    {
      ttlMs: 150 * 1000,
      onUpdate,
      forceNetwork,
    }
  );
}

async function loadAllAnnouncementsUncached(): Promise<Announcement[]> {
  try {
    const token = await getAccessToken();
    const res = await apiCall<ListResponse>("/api/announcements?all=true", token, {
      forceNetwork: true,
    });
    if (res && Array.isArray(res.announcements)) {
      const list = fromServer(res.announcements);
      saveLocalAnnouncements(list, false);
      return list;
    }
  } catch {
    // The saved copy is shown instead
  }
  return loadLocalAnnouncements();
}

/** Create an announcement. Only `ok` once the server has saved it: a copy in this browser would never reach a student. */
export async function createAnnouncementAction(
  input: AnnouncementInput
): Promise<{ ok: boolean; announcement?: Announcement; announcements?: Announcement[]; error?: string }> {
  const title = (input.title || "").trim();
  const content = (input.content || "").trim();
  if (title.length < 3) {
    return { ok: false, error: "Announcement title must be at least 3 characters." };
  }
  if (content.length < 5) {
    return { ok: false, error: "Announcement message must be at least 5 characters." };
  }

  const targetClasses = normalizeTargetClasses(input.targetClasses);
  const priority: AnnouncementPriority =
    input.priority === "urgent" || input.priority === "low" ? input.priority : "normal";
  const isPinned = parseStrictBoolean(input.isPinned, false);
  const isActive = parseStrictBoolean(input.isActive, true);

  const token = await getAccessToken();
  try {
    const res = await apiCall<ListResponse>("/api/announcements", token, {
      method: "POST",
      body: {
        ...input,
        title,
        content,
        targetClasses,
        priority,
        isPinned,
        isActive,
      },
    });

    return finishSave(res, "The announcement was not published.");
  } catch (err) {
    return refused(err, "The announcement was not published.");
  }
}

type SaveResult = { ok: boolean; announcement?: Announcement; announcements?: Announcement[]; error?: string };

/** Turns the server's reply to a save into a result, and keeps its fresh list. No reply means it was not saved. */
function finishSave(res: ListResponse | null, problem: string): SaveResult {
  if (!res || !Array.isArray(res.announcements)) return { ok: false, error: `${problem} ${SAVE_UNCONFIRMED}` };
  const announcements = fromServer(res.announcements);
  saveLocalAnnouncements(announcements);
  return {
    ok: true,
    announcement: res.announcement ? normalizeAnnouncementItem(res.announcement) : undefined,
    announcements,
  };
}

const refused = (err: unknown, problem: string): SaveResult => ({
  ok: false,
  error: err instanceof Error && err.message ? err.message : `${problem} ${SAVE_UNCONFIRMED}`,
});

/** Update an announcement (toggle pin, active status, edit content) */
export async function updateAnnouncementAction(
  id: string,
  updates: Partial<AnnouncementInput>
): Promise<{ ok: boolean; announcement?: Announcement; announcements?: Announcement[]; error?: string }> {
  const token = await getAccessToken();
  try {
    const res = await apiCall<ListResponse>("/api/announcements", token, {
      method: "PATCH",
      body: {
        id,
        ...updates,
        ...(updates.isPinned !== undefined
          ? { isPinned: parseStrictBoolean(updates.isPinned, false) }
          : {}),
        ...(updates.isActive !== undefined
          ? { isActive: parseStrictBoolean(updates.isActive, true) }
          : {}),
      },
    });
    return finishSave(res, "The change was not saved.");
  } catch (err) {
    return refused(err, "The change was not saved.");
  }
}

/** Delete an announcement */
export async function deleteAnnouncementAction(
  id: string
): Promise<{ ok: boolean; announcements?: Announcement[]; error?: string }> {
  const token = await getAccessToken();
  try {
    const res = await apiCall<ListResponse>("/api/announcements", token, {
      method: "DELETE",
      body: { id },
    });
    return finishSave(res, "The announcement was not deleted.");
  } catch (err) {
    return refused(err, "The announcement was not deleted.");
  }
}
