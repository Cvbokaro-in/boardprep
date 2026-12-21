import test from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { comparableMath, formulaToInsert, insideFormula, needsMathPreview, plainMath, readSymbolCodes, repairJsonBackslashes, simpleFormula, splitMath, tidyMath, toFormula, typedMath } from "../src/lib/mathText";

test("maths: simple formulas become plain characters", () => {
  for (const [tex, want] of [
    ["x^2-3x-4", "x² − 3x − 4"], ["\\sqrt{5}", "√5"], ["2^{x+3}", "2^(x+3)"], ["30^\\circ", "30°"], ["10^{-2}", "10⁻²"], ["a_{10}=62", "a₁₀ = 62"],
    ["\\sin^2\\theta+\\cos^2\\theta=1", "sin²θ + cos²θ = 1"], ["\\text{H}_2\\text{SO}_4", "H₂SO₄"], ["-4, 7", "−4, 7"], ["x \\leq -3", "x ≤ −3"],
    ["DE \\parallel BC", "DE ∥ BC"], ["S_n", "S_n"], ["\\alpha^2+\\beta^2", "α² + β²"], ["f'(x)", "f′(x)"],
  ]) assert.equal(simpleFormula(tex), want, tex);
});

test("maths: anything needing real layout is left for the renderer", () => {
  for (const tex of ["\\frac{1}{2}", "\\sqrt{x+1}", "\\sqrt[3]{27}", "\\int_0^1 x\\,dx", "\\begin{bmatrix}1&2\\\\3&4\\end{bmatrix}", "\\vec{a}", "x_{n+1}", "\\frac{1"]) {
    assert.equal(simpleFormula(tex), null, tex);
  }
});

test("maths: one question never mixes two styles", () => {
  assert.equal(tidyMath("Zeroes of $x^2-4$ are"), "Zeroes of x² − 4 are");
  assert.equal(tidyMath("If $x^2=4$, find $\\frac{1}{x}$"), "If $x^2=4$, find $\\frac{1}{x}$");
});

test("maths: line breaks written as \\n become real ones, maths commands do not", () => {
  assert.equal(tidyMath("Less.\\n(i) Form it.\\n(ii) Solve."), "Less.\n(i) Form it.\n(ii) Solve.");
  assert.equal(tidyMath("$x \\neq 2$"), "x ≠ 2");
});

test("maths: single backslashes in the AI's JSON survive", () => {
  const read = (body: string) => JSON.parse(repairJsonBackslashes(`{"t":"${body}"}`)).t;
  assert.equal(read("$\\frac{1}{2}$"), "$\\frac{1}{2}$"); // sent with one backslash: JSON would read a form feed
  assert.equal(read("$\\\\frac{1}{2}$"), "$\\frac{1}{2}$"); // sent correctly
  assert.equal(read("$\\theta \\times \\neq \\beta \\rho \\sqrt{2}$"), "$\\theta \\times \\neq \\beta \\rho \\sqrt{2}$");
  assert.equal(read("$3\\,cm \\{1\\}$"), "$3\\,cm \\{1\\}$");
  assert.equal(read("Line one\\nLine two\\ni) first\\tTab \\\"q\\\" \\u00b2"), 'Line one\nLine two\ni) first\tTab "q" ²');
});

test("maths: symbols the AI spelled out as codes become the symbol", () => {
  assert.equal(tidyMath("sin\\u00b2\\u03b8 + \\u221a5"), "sin²θ + √5");
  assert.equal(readSymbolCodes("\\\\u221a3"), "√3");
  assert.equal(readSymbolCodes("$\\upsilon$ and \\u0007"), "$\\upsilon$ and \\u0007"); // a real command and a control code stay as they are
});

test("maths: money is not a formula", () => {
  assert.deepEqual(splitMath("It costs $5 and $10."), [{ kind: "text", value: "It costs $5 and $10." }]);
  assert.equal(needsMathPreview("It costs $5 and $10."), false);
});

test("maths: code without dollar signs is still found", () => {
  assert.deepEqual(splitMath("Find \\frac{1}{2} of it").map((p) => [p.kind, p.value]), [["text", "Find "], ["formula", "\\frac{1}{2}"], ["text", " of it"]]);
});

test("maths: what people type by hand is drawn", () => {
  const show = (s: string) => typedMath(s).map((p) => (p.kind === "plain" ? p.value : `<${p.kind}>${p.value}</${p.kind}>`)).join("");
  assert.equal(show("x^2 + 10^-3"), "x<sup>2</sup> + 10<sup>−3</sup>");
  assert.equal(show("2^(x+1) and e^(a(b+c))"), "2<sup>x+1</sup> and e<sup>a(b+c)</sup>");
  assert.equal(show("(a+b)^2 = a_1"), "(a+b)<sup>2</sup> = a<sub>1</sub>");
  assert.equal(show("sqrt(5) <= 3"), "<root>5</root> ≤ 3");
  assert.equal(show("my_file_name, snake_case, x^"), "my_file_name, snake_case, x^");
});

test("maths: plain version and comparing answers", () => {
  assert.equal(plainMath("$\\frac{\\sqrt{3}}{2}$"), "(√(3))/2");
  assert.ok(!/[\\{}$]/.test(plainMath("$\\int_0^{\\pi/2}\\frac{\\sin^3 x}{\\cos x}\\,dx$")));
  const same = (s: string) => comparableMath(s).replace(/[^a-z0-9]+/gi, " ").trim();
  assert.equal(same("x²"), same("x^2"));
  assert.equal(same("$x^{2}$"), same("x^2"));
});

test("maths: the bar of a root covers exactly what is under it", () => {
  const roots = (s: string) => typedMath(s).filter((p) => p.kind === "root").map((p) => p.value);
  assert.deepEqual(roots("√5 + √x + √2x"), ["5", "x", "2"]);
  assert.deepEqual(roots("√(x + (1 − y)) and sqrt(12)"), ["x + (1 − y)", "12"]);
  assert.deepEqual(roots("√ alone, √() and √(open"), []);
  assert.ok(needsMathPreview("√5"));
});

test("maths: knows when the cursor is inside a formula", () => {
  const text = "Find $\\frac{1}{2}$ of $5 and $$x$$";
  assert.equal(insideFormula(text, 3), false);
  assert.equal(insideFormula(text, 5), false); // just before the first dollar
  assert.equal(insideFormula(text, 12), true);
  assert.equal(insideFormula(text, text.indexOf(" of")), false);
  assert.equal(insideFormula(text, text.indexOf("5 and")), false); // money
  assert.equal(insideFormula(text, text.length - 3), true);
});

test("maths: everyday typing becomes a formula that can be drawn", () => {
  for (const [typed, want] of [
    ["x^2 + 1", "x^{2} + 1"], ["sqrt(x^2+1)", "\\sqrt{x^{2}+1}"], ["√5", "\\sqrt{5}"], ["2^(x+3)", "2^{x+3}"], ["area of base", "\\text{area of base}"],
    ["sin x", "\\sin  x"], ["50%", "50\\%"], ["ab", "ab"], ["\\frac{1}{2}", "\\frac{1}{2}"], ["$x$", "x"], ["a * b <= c", "a × b ≤ c"], ["x^10", "x^{10}"],
  ]) {
    assert.equal(toFormula(typed), want);
    assert.doesNotThrow(() => katex.renderToString(`\\frac{${want}}{2}`, { strict: "ignore" }));
  }
});

test("maths: a formula never lands as dollar signs inside dollar signs", () => {
  assert.equal(formulaToInsert("\\frac{1}{2}", true), "\\frac{1}{2}");
  assert.equal(formulaToInsert("\\frac{1}{2}", false), "$\\frac{1}{2}$");
  assert.equal(formulaToInsert("x^{2}", false), "x²");
  const beforeDigit = formulaToInsert("\\frac{1}{2}", false, "5") + "5";
  assert.deepEqual(splitMath(beforeDigit).map((p) => p.kind), ["formula", "text"]);
});
