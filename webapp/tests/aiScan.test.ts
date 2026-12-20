import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeScanned } from "../src/functions/aiDraft";

test("scan: a marked MCQ answer is kept", () => {
  const r = sanitizeScanned({ questions: [{ type: "mcq", text: "HCF of 26 and 91?", options: ["13", "26", "7", "91"], answerFound: true, correctOptionIndex: 0 }] }, 15);
  assert.equal(r.questions[0].correctOptionIndex, 0);
  assert.equal(r.questions[0].answerMissing, false);
});

test("scan: an unmarked MCQ is kept with no answer selected and flagged", () => {
  const r = sanitizeScanned({ questions: [{ type: "mcq", text: "Zeroes of x^2 - 4?", options: ["0", "1", "2", "3"], answerFound: false, correctOptionIndex: -1, suggestedOptionIndex: 2 }] }, 15);
  assert.equal(r.questions.length, 1);
  assert.equal(r.questions[0].correctOptionIndex, -1);
  assert.equal(r.questions[0].answerMissing, true);
  assert.equal(r.questions[0].suggestedOptionIndex, 2);
});

test("scan: answerFound false wins over a stray index, so a guess is never passed off as marked", () => {
  const r = sanitizeScanned({ questions: [{ type: "mcq", text: "Pick one option", options: ["a", "b"], answerFound: false, correctOptionIndex: 1 }] }, 15);
  assert.equal(r.questions[0].correctOptionIndex, -1);
  assert.equal(r.questions[0].answerMissing, true);
});

test("scan: subjective with and without a written answer", () => {
  const r = sanitizeScanned({ questions: [
    { type: "short-answer", text: "Find the LCM of 12 and 18.", answerFound: true, sampleAnswer: "36" },
    { type: "short-answer", text: "Sum and product of zeroes?", answerFound: false, sampleAnswer: "", suggestedAnswer: "5 and 6" },
  ] }, 15);
  assert.equal(r.questions[0].sampleAnswer, "36");
  assert.equal(r.questions[0].answerMissing, false);
  assert.equal(r.questions[1].sampleAnswer, "");
  assert.equal(r.questions[1].answerMissing, true);
  assert.equal(r.questions[1].suggestedAnswer, "5 and 6");
});

test("scan: an out-of-range suggestion is dropped and an MCQ with one option becomes subjective", () => {
  const r = sanitizeScanned({ questions: [
    { type: "mcq", text: "Which is right?", options: ["x", "y"], answerFound: false, suggestedOptionIndex: 7 },
    { type: "mcq", text: "Only one choice printed", options: ["x"] },
  ] }, 15);
  assert.equal(r.questions[0].suggestedOptionIndex, undefined);
  assert.equal(r.questions[1].type, "short-answer");
});

test("scan: caps at max but counts everything found, and passes the problem through", () => {
  const many = Array.from({ length: 20 }, (_, i) => ({ type: "short-answer", text: `Question number ${i + 1}`, sampleAnswer: "ok" }));
  const r = sanitizeScanned({ questions: many }, 15);
  assert.equal(r.questions.length, 15);
  assert.equal(r.found, 20);
  assert.equal(sanitizeScanned({ questions: [], problem: "Too blurry." }, 15).problem, "Too blurry.");
});

const mcq = (over: object) => ({ number: "4", type: "mcq", text: "Find the value of it", options: ["(a) 21", "(b) 25", "(c) 29", "(d) 17"], answerFound: true, ...over });

test("scan: the printed answer key beats a misread position, and the teacher is told", () => {
  const r = sanitizeScanned({ answerKey: [{ number: "Q4", answer: "(a)" }], questions: [mcq({ answerAsPrinted: "(a)", correctOptionIndex: 2, suggestedOptionIndex: 0 })] }, 15);
  assert.equal(r.questions[0].correctOptionIndex, 0);
  assert.ok(r.questions[0].answerDoubt);
  assert.deepEqual(r.questions[0].options, ["21", "25", "29", "17"]);
});

test("scan: a key that the AI's own working disagrees with is kept but flagged", () => {
  const q = sanitizeScanned({ questions: [mcq({ answerAsPrinted: "B.", correctOptionIndex: 1, suggestedOptionIndex: 0 })] }, 15).questions[0];
  assert.equal(q.correctOptionIndex, 1);
  assert.match(q.answerDoubt ?? "", /paper says B.*works it out as A/);
  assert.equal(q.suggestedOptionIndex, 0);
});

test("scan: a key is not used when question numbers repeat, or when the answer is a value and not a label", () => {
  const twice = sanitizeScanned({ answerKey: [{ number: "4", answer: "(a)" }], questions: [mcq({ answerFound: false }), mcq({ answerFound: false })] }, 15);
  assert.deepEqual(twice.questions.map((q) => q.correctOptionIndex), [-1, -1]);
  const value = sanitizeScanned({ questions: [mcq({ answerAsPrinted: "3", correctOptionIndex: 1 })] }, 15).questions[0];
  assert.equal(value.correctOptionIndex, 1);
  assert.equal(value.answerDoubt, undefined);
});

test("scan: a correct option beyond the fourth is asked for, never moved to another option", () => {
  const q = sanitizeScanned({ questions: [mcq({ options: ["p", "q", "r", "s", "t"], correctOptionIndex: 4 })] }, 15).questions[0];
  assert.equal(q.options.length, 4);
  assert.equal(q.correctOptionIndex, -1);
  assert.equal(q.answerMissing, true);
});

test("scan: 'only MCQ' is applied before the limit, so later MCQs are not lost", () => {
  const list = [...Array.from({ length: 5 }, (_, i) => ({ type: "short-answer", text: `Explain part ${i}` })), mcq({})];
  const r = sanitizeScanned({ questions: list }, 2, "mcq");
  assert.equal(r.questions.length, 1);
  assert.equal(r.found, 1);
});

test("scan: pages that may be turned are reported, upright ones are not", () => {
  const pages = [{ file: 1, topOfTextPoints: "up" }, { file: 2, topOfTextPoints: "down" }, { file: "x", topOfTextPoints: "left" }];
  assert.deepEqual(sanitizeScanned({ pages, questions: [] }, 15).notUpright, [2]);
});
