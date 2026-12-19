import assert from "node:assert/strict";
import { test } from "node:test";
import { getTodayDateString, optionLetter } from "../src/services/qotdService.ts";

test("an option that starts with the word A is not read as the letter A", () => {
  for (const s of ["A convex lens", "a concave mirror", "carbon", "d orbital", "Both of these"]) assert.equal(optionLetter(s), null, s);
  for (const [s, l] of [["B", "b"], ["(c)", "c"], ["d.", "d"], ["option a", "a"], ["b) 12 cm", "b"]]) assert.equal(optionLetter(s), l, s);
});

test("today is the day in India, whatever clock the server runs on", () => {
  assert.equal(getTodayDateString(new Date("2026-12-19T22:00:00Z")), "2026-12-20"); // 03:30 in India
  assert.equal(getTodayDateString(new Date("2026-12-19T18:00:00Z")), "2026-12-19");
});
