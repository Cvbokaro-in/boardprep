import assert from "node:assert/strict";
import { test } from "node:test";
import type { HttpError } from "../src/config/supabaseAdmin.ts";
import { createAnnouncement, updateAnnouncement } from "../src/services/announcementService.ts";

const input = { title: "Unit test", content: "Chapters 3 and 4" };
const refused = (message: RegExp) => (err: HttpError) => err.status === 400 && message.test(err.message);

test("an announcement cannot be published or edited with an expiry that has passed or is not a date", async () => {
  for (const [expiresAt, message] of [
    [new Date(Date.now() - 86_400_000).toISOString(), /in the past/],
    [new Date(Date.now() - 1000).toISOString(), /in the past/],
    ["not a date", /not a valid date/],
    // JavaScript would quietly turn these into 3 March 2099 and the year 99999.
    ["2099-02-31T10:00:00.000Z", /not a valid date/],
    ["99999", /not a valid date/],
  ] as const) {
    await assert.rejects(createAnnouncement("t", "T", { ...input, expiresAt }), refused(message));
    await assert.rejects(updateAnnouncement("missing", { expiresAt }), refused(message));
  }
});

test("a future expiry, or none, passes the check", async () => {
  // An unknown id gets past the expiry check and stops at 404, so nothing is saved.
  for (const expiresAt of [new Date(Date.now() + 60_000).toISOString(), null, ""]) {
    await assert.rejects(updateAnnouncement("missing", { expiresAt }), (err: HttpError) => err.status === 404);
  }
});
