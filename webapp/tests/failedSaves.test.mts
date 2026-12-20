import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

/*
 * When the server fails, the app must say so. It used to show a made-up 0 percent for a mock test, "published" for work that was
 * never saved, deleted notices, and an empty doubts list.
 */
class MemoryStorage {
  map = new Map<string, string>();
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
  removeItem(k: string) { this.map.delete(k); }
  clear() { this.map.clear(); }
}
const g = globalThis as any;
g.localStorage = new MemoryStorage();
g.sessionStorage = new MemoryStorage();
g.window = Object.assign(new EventTarget(), { localStorage: g.localStorage, sessionStorage: g.sessionStorage, location: new URL("http://localhost/") });

const mocks = await import("../src/lib/mocks.ts");
const announcements = await import("../src/lib/announcements.ts");
const doubts = await import("../src/lib/doubts.ts");
const { clearClientCache } = await import("../src/lib/clientCache.ts");
const { questions } = await import("../src/data/content.ts");

type Reply = { status?: number; body?: unknown } | "offline";
let calls = 0;
const serverSays = (...replies: Reply[]) => {
  calls = 0;
  g.fetch = async () => {
    const r = replies[Math.min(calls++, replies.length - 1)];
    if (r === "offline") throw new TypeError("fetch failed");
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status ?? 200 });
  };
};

const TEST_ID = "11111111-2222-4333-8444-555555555555";
beforeEach(() => {
  g.localStorage.clear();
  g.sessionStorage.clear();
  clearClientCache();
  g.sessionStorage.setItem("boardprep.session", JSON.stringify({ userId: "local-student", role: "student", displayName: "T" }));
});

test("a published test is never marked in the browser when submitting fails", async () => {
  for (const reply of [{ status: 500 }, { status: 429, body: { error: "Too many requests." } }, { status: 401 }, "offline"] as Reply[]) {
    // What the browser really holds during a test: the questions, without the answers.
    clearClientCache();
    serverSays({ body: { test: { id: TEST_ID, title: "T", classLevel: 10, questionIds: ["q1"], questions: [{ id: "q1", type: "mcq", text: "?", marks: 1, options: ["a", "b"], chapterId: "c" }] } } });
    await mocks.fetchMockById(TEST_ID);
    serverSays(reply);
    await assert.rejects(mocks.submitMockTest(TEST_ID, { q1: "1" }));
  }
});

test("submitting retries once when the sign-in token has expired", async () => {
  serverSays({ status: 401 }, { status: 201, body: { attempt: { id: "real" } } });
  assert.equal((await mocks.submitMockTest(TEST_ID, { q1: "1" })).id, "real");
  assert.equal(calls, 2);
});

test("a built-in practice test can still be marked offline, with its real answers", async () => {
  serverSays("offline");
  const q = questions.find((x) => x.id === mocks.getInitialMockById("mock-maths-1")!.questionIds[0])!;
  const right = q.type === "mcq" ? String(q.correctOptionIndex) : q.sampleAnswer!;
  const attempt = await mocks.submitMockTest("mock-maths-1", { [q.id]: right });
  assert.equal(attempt.result.earned, q.marks);
});

test("a mock test that was not saved is not reported as published, or kept as if it were", async () => {
  const paper = { title: "Unit 5", classLevel: 10 as const, subjectId: "maths-10", durationMinutes: 15, questions: [{ type: "mcq" as const, text: "2+2?", marks: 1, options: ["3", "4"], correctOptionIndex: 1 }] };
  for (const reply of [{ status: 500 }, { status: 401 }, "offline"] as Reply[]) {
    serverSays(reply);
    await assert.rejects(mocks.createMock(paper), /not published/);
  }
  assert.deepEqual(mocks.loadLocalCustomMocks(), []);
  serverSays({ status: 500 });
  await assert.rejects(mocks.deleteMock(TEST_ID), /not deleted/);
});

const notice = { id: "n1", title: "Holiday", content: "School is closed", targetClasses: ["all"], isActive: true, isPinned: false, createdAt: "2026-12-19T00:00:00Z" };

test("an announcement the server did not save is not reported as published", async () => {
  serverSays({ status: 503 });
  for (const res of [
    await announcements.createAnnouncementAction({ title: "Holiday", content: "School is closed" } as any),
    await announcements.updateAnnouncementAction("n1", { isPinned: true }),
    await announcements.deleteAnnouncementAction("n1"),
  ]) {
    assert.equal(res.ok, false);
    assert.match(res.error!, /not (published|saved|deleted)/);
  }
  assert.deepEqual(announcements.loadLocalAnnouncements(), []);
});

test("a deleted announcement goes away, and the saved copy is used only when the server cannot answer", async () => {
  serverSays({ body: { announcements: [notice] } });
  assert.equal((await announcements.loadStudentAnnouncements(10)).length, 1);
  clearClientCache();
  serverSays("offline");
  assert.equal((await announcements.loadStudentAnnouncements(10)).length, 1);
  clearClientCache();
  serverSays({ body: { announcements: [] } });
  assert.deepEqual(await announcements.loadStudentAnnouncements(10), []);
  assert.deepEqual(announcements.loadLocalAnnouncements(), []);
});

test("doubts: a failed delete keeps the list, and a failed answer is not reported as sent", async () => {
  serverSays({ status: 500 });
  await assert.rejects(doubts.removeDoubt("u", "d1"), /not deleted/);
  assert.equal((await doubts.resolveDoubtAction("d1", "Because")).ok, false);
  assert.equal((await doubts.discardDoubtAction("d1")).ok, false);
});
