import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyStudentToken } from "../src/config/supabaseAdmin.ts";
import { isTestEmail } from "../src/config/testLogin.ts";
import { createDoubt } from "../src/services/doubtService.ts";

test("any @boardprep.local email is a student, whatever comes before the @", async () => {
  for (const email of ["user@boardprep.local", "admin@boardprep.local", "teacher@boardprep.local", "009@boardprep.local"]) {
    assert.deepEqual(await verifyStudentToken(email), { userId: email, role: "student" });
  }
});

test("lookalike addresses are not let in", async () => {
  for (const email of ["user@boardprep.local.evil.com", "user@notboardprep.local", "user@x.boardprep.local", "@boardprep.local", "a@b@boardprep.local", "user@gmail.com"]) {
    assert.equal(isTestEmail(email), false, email);
    await assert.rejects(verifyStudentToken(email), email);
  }
});

test("a test login cannot post a doubt under a real student's name", async () => {
  await assert.rejects(createDoubt("user@boardprep.local", { classLevel: 10, subjectId: "x", text: "x" } as never), { status: 403 });
});
