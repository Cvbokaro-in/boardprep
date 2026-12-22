import assert from "node:assert/strict";
import { test } from "node:test";
import { checkScheduledDay, createQotd, getTodayDateString, optionLetter, updateQotd } from "../src/services/qotdService.ts";

test("an option that starts with the word A is not read as the letter A", () => {
  for (const s of ["A convex lens", "a concave mirror", "carbon", "d orbital", "Both of these"]) assert.equal(optionLetter(s), null, s);
  for (const [s, l] of [["B", "b"], ["(c)", "c"], ["d.", "d"], ["option a", "a"], ["b) 12 cm", "b"]]) assert.equal(optionLetter(s), l, s);
});

test("today is the day in India, whatever clock the server runs on", () => {
  assert.equal(getTodayDateString(new Date("2026-12-19T22:00:00Z")), "2026-12-20"); // 03:30 in India
  assert.equal(getTodayDateString(new Date("2026-12-19T18:00:00Z")), "2026-12-19");
});

test("a question cannot be scheduled for a day that has passed or does not exist", async () => {
  const today = getTodayDateString();
  const yesterday = getTodayDateString(new Date(Date.now() - 86_400_000));
  assert.equal(checkScheduledDay(today), today);
  assert.equal(checkScheduledDay("2096-02-29"), "2096-02-29");
  assert.throws(() => checkScheduledDay(yesterday), /already passed/);
  for (const bad of ["2099-02-31", "2099-02-29", "2099-13-01", "tomorrow", "2099"]) assert.throws(() => checkScheduledDay(bad), /not a real date/, bad);
  // An old question can still be corrected without moving it.
  assert.equal(checkScheduledDay(yesterday, yesterday), yesterday);

  const input = { question_text: "Q", correct_answer: "A", subject: "Physics", class_level: 10 };
  await assert.rejects(createQotd(null, { ...input, scheduled_date: yesterday }), /already passed/);
  await assert.rejects(updateQotd("q", { scheduled_date: "2099-02-31" }), /not a real date/);
});
