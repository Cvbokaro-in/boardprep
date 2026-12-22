/*
 * Maths inside question text. Questions are stored as ordinary text in which harder formulas sit between dollar signs, the
 * way the AI and most maths tools write them: "Find $\frac{1}{x}$". Simple maths is kept as plain characters (x² − 4, √5, θ ≤ 90°)
 * so a teacher can read and edit it in a normal text box. components/MathText.tsx draws both.
 */

const GREEK_AND_SIGNS: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "θ",
  iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", varphi: "φ",
  chi: "χ", psi: "ψ", omega: "ω", Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Sigma: "Σ", Pi: "Π", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  times: "×", div: "÷", cdot: "·", pm: "±", mp: "∓", le: "≤", leq: "≤", leqslant: "≤", ge: "≥", geq: "≥", geqslant: "≥",
  ne: "≠", neq: "≠", approx: "≈", equiv: "≡", sim: "~", cong: "≅", propto: "∝", infty: "∞", degree: "°", circ: "∘",
  angle: "∠", triangle: "△", parallel: "∥", perp: "⊥", in: "∈", notin: "∉", subset: "⊂", subseteq: "⊆", cup: "∪", cap: "∩",
  emptyset: "∅", varnothing: "∅", forall: "∀", exists: "∃", to: "→", rightarrow: "→", Rightarrow: "⇒", implies: "⇒", iff: "⇔",
  Leftrightarrow: "⇔", leftarrow: "←", therefore: "∴", because: "∵", ldots: "…", dots: "…", cdots: "…", prime: "′", lt: "<", gt: ">",
  mid: "|", rightleftharpoons: "⇌",
};
const FUNCTIONS = new Set(["sin", "cos", "tan", "cot", "sec", "csc", "cosec", "log", "ln", "exp", "det", "max", "min", "arcsin", "arccos", "arctan", "gcd"]);
/** Commands only a real maths renderer can draw. Listed so that damaged backslashes can be recognised and repaired. */
const LAYOUT = [
  "frac", "dfrac", "tfrac", "sqrt", "int", "iint", "oint", "sum", "prod", "lim", "limits", "nolimits", "vec", "hat", "bar", "overline", "underline",
  "overrightarrow", "widehat", "dot", "ddot", "begin", "end", "binom", "text", "textbf", "textit", "mathrm", "mathbf", "mathbb", "mathit", "boldsymbol",
  "operatorname", "left", "right", "big", "Big", "bigg", "Bigg", "bigl", "bigr", "quad", "qquad", "displaystyle", "textstyle", "nabla", "partial",
  "boxed", "underbrace", "overbrace", "xrightarrow", "stackrel", "overset", "underset", "not", "lvert", "rvert", "vert", "Vert", "lfloor", "rfloor",
  "lceil", "rceil", "langle", "rangle", "tag", "hline", "ce", "top", "bmod", "pmod", "bot", "hbar", "ell", "setminus", "wedge", "vee", "neg",
  "hspace", "vspace", "phantom", "cancel", "substack", "cdotp", "colon", "backslash", "Re", "Im", "ast", "star", "oplus", "otimes", "bullet", "square",
];
const COMMANDS = new Set([...Object.keys(GREEK_AND_SIGNS), ...FUNCTIONS, ...LAYOUT]);

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "−": "⁻", "+": "⁺", n: "ⁿ" };
const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
const FROM_SMALL = new Map([...Object.entries(SUP), ...Object.entries(SUB)].map(([plain, small]) => [small, plain]));

/**
 * The AI answers in JSON, where a backslash is special. It often writes "\frac" with one backslash, which JSON reads as a
 * form feed followed by "rac", or "\sqrt", which is not valid JSON at all. This doubles the backslash of every maths command.
 */
export function repairJsonBackslashes(raw: string): string {
  return raw.replace(/\\\\|\\u[0-9a-fA-F]{4}|\\["/]|\\([a-zA-Z]+)([).]?)|\\/g, (whole, word?: string, after?: string) => {
    if (word === undefined) return whole === "\\" ? "\\\\" : whole;
    if (!"bfnrt".includes(word[0])) return `\\${whole}`;
    // "\ne)" or "\nu." is a line break and then a list label, not a maths command.
    if (after && word.length <= 2) return whole;
    return COMMANDS.has(word) && word !== "n" ? `\\${whole}` : whole;
  });
}

/** Reads `{...}` starting at `at`, or a single character or command when there is no brace. */
function readGroup(s: string, at: number): { body: string; end: number } | null {
  while (s[at] === " ") at++;
  if (at >= s.length) return null;
  if (s[at] === "{") {
    let depth = 0;
    for (let i = at; i < s.length; i++) {
      if (s[i] === "\\") i++;
      else if (s[i] === "{") depth++;
      else if (s[i] === "}" && --depth === 0) return { body: s.slice(at + 1, i), end: i + 1 };
    }
    return null;
  }
  const command = /^\\(?:[a-zA-Z]+|.)/.exec(s.slice(at));
  return command ? { body: command[0], end: at + command[0].length } : { body: s[at], end: at + 1 };
}

const every = (s: string, map: Record<string, string>) => (s.length > 0 && [...s].every((c) => map[c]) ? [...s].map((c) => map[c]).join("") : null);

/**
 * Writes a formula in plain characters when that loses nothing: x^2 becomes x², \sqrt{5} becomes √5, 2^{x+3} becomes 2^(x+3).
 * Returns null for anything that needs real layout (fractions, integrals, matrices). `tight` leaves out the spaces around signs.
 */
export function simpleFormula(tex: string, tight = false): string | null {
  let out = "";
  for (let i = 0; i < tex.length; ) {
    const c = tex[i];
    if (c === "\\") {
      const word = /^[a-zA-Z]+/.exec(tex.slice(i + 1))?.[0];
      if (!word) {
        const sign = tex[i + 1] ?? "";
        if (",;:! ".includes(sign)) out += sign === "!" ? "" : " ";
        else if ("%{}#&$_".includes(sign) && sign) out += sign;
        else return null;
        i += 2;
        continue;
      }
      i += 1 + word.length;
      if (word === "left" || word === "right") {
        if (tex[i] === ".") return null;
      } else if (word === "quad" || word === "qquad") out += "  ";
      else if (word === "displaystyle" || word === "textstyle") out += "";
      else if (word === "text" || word === "mathrm" || word === "operatorname") {
        const g = readGroup(tex, i);
        if (!g || /[\\$^_{}]/.test(g.body)) return null;
        out += g.body;
        i = g.end;
      } else if (word === "sqrt") {
        const g = readGroup(tex, i);
        const body = g && simpleFormula(g.body, true);
        if (!g || !body || !/^(?:\d+|[a-zA-Zα-ω])$/.test(body)) return null;
        out += `√${body}`;
        i = g.end;
      } else if (FUNCTIONS.has(word)) {
        out += `${/[\p{L}\d)]$/u.test(out) ? " " : ""}${word}${/^\s*[\^_({]/.test(tex.slice(i)) ? "" : " "}`;
      } else if (GREEK_AND_SIGNS[word]) out += GREEK_AND_SIGNS[word];
      else return null;
    } else if (c === "^" || c === "_") {
      const g = readGroup(tex, i + 1);
      const body = g && simpleFormula(g.body, true)?.trim();
      if (!g || !body || !out.trim()) return null;
      if (c === "^") {
        if (body === "∘" || body === "°") out += "°";
        else if (/^′+$/.test(body)) out += body;
        else out += every(body, SUP) ?? `^(${body})`;
      } else if (every(body, SUB)) out += every(body, SUB);
      else if (/^[a-z]$/i.test(body) && /(?:^|[^\p{L}])\p{L}$/u.test(out)) out += `_${body}`;
      else return null;
      i = g.end;
    } else if (c === "{" || c === "}" || c === "&") {
      if (c === "&") return null;
      i++;
    } else {
      out += c === "-" ? "−" : c === "'" ? "′" : c === "*" ? "×" : c;
      i++;
    }
  }
  if (!tight) {
    out = out
      .replace(/\s*([=≤≥≠≈≡<>⇒⇔→±×÷])\s*/g, " $1 ")
      .replace(/([\p{L}\p{N})\]°′²³%])\s*([+−])\s*(?=\S)/gu, "$1 $2 ");
    // A sign that opens an exponent or follows an operator belongs to its number: 2 × −3, not 2 × − 3.
    out = out.replace(/([=≤≥≠<>×÷±(,]\s*)([+−])\s+/g, "$1$2");
    // Inside ^( ) keep it tight.
    out = out.replace(/\^\(([^()]*)\)/g, (_, inner: string) => `^(${inner.replace(/\s*([+−=×÷])\s*/g, "$1")})`);
  }
  return out.replace(/ {2,}/g, " ").trim();
}

export type MathPart = { kind: "text" | "formula" | "display"; value: string };

/** A bare command typed or returned without dollar signs, such as \frac{1}{2}: where does it end? */
function bareCommandEnd(s: string, at: number): number {
  const word = /^\\([a-zA-Z]+)/.exec(s.slice(at))?.[1];
  if (!word || !COMMANDS.has(word)) return -1;
  if (word === "begin") {
    const env = /^\\begin\{([a-zA-Z]+\*?)\}/.exec(s.slice(at))?.[1];
    const close = env ? s.indexOf(`\\end{${env}}`, at) : -1;
    return close < 0 ? -1 : close + `\\end{${env}}`.length;
  }
  let end = at + 1 + word.length;
  if (s[end] === "[") {
    const close = s.indexOf("]", end);
    if (close > 0) end = close + 1;
  }
  // Take the {arguments} and any power or index that belongs to it.
  for (;;) {
    if (s[end] === "{") {
      const g = readGroup(s, end);
      if (!g) break;
      end = g.end;
    } else if ((s[end] === "^" || s[end] === "_") && s[end + 1]) {
      const g = readGroup(s, end + 1);
      if (!g) break;
      end = g.end;
    } else break;
  }
  return end;
}

/** Splits text into ordinary words and formulas. A dollar sign that is money ("$5 and $10") is left alone. */
export function splitMath(text: string): MathPart[] {
  const parts: MathPart[] = [];
  let plain = "";
  const push = (kind: "formula" | "display", value: string) => {
    if (plain) parts.push({ kind: "text", value: plain });
    plain = "";
    parts.push({ kind, value: value.trim() });
  };
  for (let i = 0; i < text.length; ) {
    const rest = text.slice(i);
    const block = /^\$\$([\s\S]+?)\$\$/.exec(rest) ?? /^\\\[([\s\S]+?)\\\]/.exec(rest);
    const inline = /^\$(?![\s$])((?:\\.|[^$\\])+?)\$(?!\d)/.exec(rest) ?? /^\\\(([\s\S]+?)\\\)/.exec(rest);
    const found = block ?? (inline && !/\s$/.test(inline[1]) ? inline : null);
    if (found) {
      push(block ? "display" : "formula", found[1]);
      i += found[0].length;
      continue;
    }
    if (text[i] === "\\") {
      const end = bareCommandEnd(text, i);
      if (end > 0) {
        push("formula", text.slice(i, end));
        i = end;
        continue;
      }
    }
    plain += text[i++];
  }
  if (plain) parts.push({ kind: "text", value: plain });
  return parts;
}

/** The AI sometimes spells a symbol out as a code: \\u221a for √. Turn those back into the symbol. */
export const readSymbolCodes = (text: string): string =>
  text.replace(/\\{1,2}u([0-9a-f]{4})/gi, (code, hex: string) => {
    const n = parseInt(hex, 16);
    return n < 0x20 || (n >= 0xd800 && n <= 0xdfff) ? code : String.fromCharCode(n);
  });

/** Tidies text that came from the AI: real line breaks, and simple maths as plain characters. */
export function tidyMath(raw: string): string {
  const text = readSymbolCodes(raw)
    .replace(/\r\n?/g, "\n")
    .replace(/\\n(?![a-z])/g, "\n")
    .replace(/[ \t\f\v\u00a0]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const parts = splitMath(text);
  const simple = parts.map((p) => (p.kind === "text" ? p.value : simpleFormula(p.value)));
  // All or nothing: one question should not mix two styles of x².
  if (simple.every((s) => s !== null)) return simple.join("");
  return parts.map((p) => (p.kind === "text" ? p.value : p.kind === "display" ? `$$${p.value}$$` : `$${p.value}$`)).join("");
}

/** The same text without any maths code, for screen readers, for marking by keywords, and while the maths font loads. */
export function plainMath(text: string): string {
  const flat = (tex: string): string => {
    const simple = simpleFormula(tex);
    if (simple !== null) return simple;
    let s = tex;
    for (let i = 0; i < 6; i++) {
      s = s
        .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a: string, b: string) => {
          const wrap = (x: string) => (/^[\w.°√]+$/.test(x.trim()) ? x.trim() : `(${x.trim()})`);
          return `${wrap(a)}/${wrap(b)}`;
        })
        .replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, (_, n: string, x: string) => `${every(n.trim(), SUP) ?? `${n}-th root of `}√(${x})`)
        .replace(/\\sqrt\s*\{([^{}]*)\}/g, "√($1)")
        .replace(/\\(?:text|mathrm|mathbf|operatorname|overline|vec|hat|bar|boxed|overrightarrow)\s*\{([^{}]*)\}/g, "$1")
        .replace(/[\^]\{([^{}]*)\}/g, (_, x: string) => every(x.trim().replace(/\s/g, ""), SUP) ?? `^(${x.trim()})`)
        .replace(/_\{([^{}]*)\}/g, (_, x: string) => every(x.trim(), SUB) ?? `_${x.trim()}`);
    }
    return s
      .replace(/\\begin\{[^}]*\}(?:\{[^}]*\})?/g, "[")
      .replace(/\\end\{[^}]*\}/g, "]")
      .replace(/\\\\/g, "; ")
      .replace(/&/g, " ")
      .replace(/\\int\b/g, "∫")
      .replace(/\\sum\b/g, "Σ")
      .replace(/\\(?:left|right|displaystyle|textstyle|limits|quad|qquad|[,;:! ])/g, " ")
      .replace(/\^\\circ/g, "°")
      .replace(/\\([a-zA-Z]+)/g, (_, w: string) => GREEK_AND_SIGNS[w] ?? `${w} `)
      .replace(/\^(\d)/g, (_, d: string) => SUP[d])
      .replace(/_(\d)/g, (_, d: string) => SUB[d])
      .replace(/[{}]/g, "")
      .replace(/ {2,}/g, " ")
      .trim();
  };
  return splitMath(text).map((p) => (p.kind === "text" ? p.value : flat(p.value))).join("");
}

/** x² and x^2 and $x^{2}$ all become "x 2", so answers written in different ways can be compared word by word. */
export const comparableMath = (text: string): string =>
  (/[\\$]/.test(text) ? plainMath(text) : text).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ₀-₉]+/g, (run) => ` ${[...run].map((c) => FROM_SMALL.get(c) ?? "").join("")} `);

export type TextPiece = { kind: "plain" | "sup" | "sub" | "root"; value: string };

function closingBracket(s: string, at: number): number {
  let depth = 0;
  for (let i = at; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")" && --depth === 0) return i;
  }
  return -1;
}

/** Finds maths a person typed without any code: x^2, 10^-3, 2^(x+1), a_1, sqrt(5), <=. */
export function typedMath(text: string): TextPiece[] {
  const s = text
    .replace(/\bsqrt\s*\(\s*(\d+|[a-zA-Z])\s*\)/gi, "√$1")
    .replace(/\bsqrt\s*(?=\()/gi, "√")
    .replace(/<=(?!=|>)/g, "≤")
    .replace(/(^|[^<>=])>=/g, "$1≥")
    .replace(/!=/g, "≠");
  const pieces: TextPiece[] = [];
  let plain = "";
  const push = (kind: "sup" | "sub" | "root", value: string) => {
    if (plain) pieces.push({ kind: "plain", value: plain });
    plain = "";
    pieces.push({ kind, value: value.replace(/-/g, "−") });
  };
  for (let i = 0; i < s.length; ) {
    if (s[i] === "√") {
      // The bar goes over exactly what is under the root: √5, √x, √(x + 1). In √2x that is only the 2.
      const close = s[i + 1] === "(" ? closingBracket(s, i + 1) : -1;
      const short = /^(?:\d+(?:\.\d+)?|\p{L}(?!\p{L}))/u.exec(s.slice(i + 1))?.[0];
      if (close > i + 2 || short) {
        push("root", short ?? s.slice(i + 2, close));
        i = short ? i + 1 + short.length : close + 1;
        continue;
      }
    }
    if (s[i] === "^" && /[\p{L}\p{N})\]°]$/u.test(plain || (pieces.at(-1)?.value ?? ""))) {
      const rest = s.slice(i + 1);
      const open = rest[0];
      if (open === "(" || open === "{") {
        const close = open === "(" ? ")" : "}";
        let depth = 0;
        let end = -1;
        for (let j = 0; j < rest.length; j++) {
          if (rest[j] === open) depth++;
          else if (rest[j] === close && --depth === 0) {
            end = j;
            break;
          }
        }
        if (end > 1) {
          push("sup", rest.slice(1, end));
          i += end + 2;
          continue;
        }
      }
      const short = /^[-−+]?(?:\d+|\p{L}(?!\p{L}))/u.exec(rest)?.[0];
      if (short) {
        push("sup", short);
        i += 1 + short.length;
        continue;
      }
    }
    if (s[i] === "_" && /(?:^|[^\p{L}\p{N}_])\p{L}$/u.test(plain)) {
      const index = /^(?:\{([\p{L}\p{N}+−-]{1,6})\}|(\d{1,3}|\p{L})(?![\p{L}\p{N}_]))/u.exec(s.slice(i + 1));
      if (index) {
        push("sub", index[1] ?? index[2]);
        i += 1 + index[0].length;
        continue;
      }
    }
    plain += s[i++];
  }
  if (plain) pieces.push({ kind: "plain", value: plain });
  return pieces;
}

/** True when the text will look different to a student than it does in a text box, so a preview helps. */
export const needsMathPreview = (text: string): boolean =>
  splitMath(text).some((p) => p.kind !== "text" || typedMath(p.value).map((x) => x.value).join("") !== p.value);

/** Is this place in the text between the dollar signs of a formula? */
export function insideFormula(text: string, at: number): boolean {
  for (const m of text.matchAll(/\$\$[\s\S]+?\$\$|\$(?![\s$])(?:\\.|[^$\\])+?(?<!\s)\$(?!\d)/g)) {
    const edge = m[0].startsWith("$$") ? 2 : 1;
    if (at >= m.index + edge && at <= m.index + m[0].length - edge) return true;
  }
  return false;
}

/** Turns maths typed the everyday way, such as x^2 + sqrt(5), into the code a formula is drawn from. */
export function toFormula(typed: string): string {
  let s = typed
    .replace(/\$/g, "")
    .trim()
    .replace(/(?<!\\)[%#&]/g, "\\$&")
    .replace(/<=(?!=|>)/g, "≤")
    .replace(/(^|[^<>=])>=/g, "$1≥")
    .replace(/!=/g, "≠")
    .replace(/\*/g, "×")
    .replace(/(?<!\\)\bsqrt\s*(?=\()/gi, "√")
    // Words stay words: without this, maths would set "area of base" as a product of letters.
    .replace(/(?<![\\a-zA-Z{])[a-zA-Z]{2,}(?: +[a-zA-Z]{2,})*/g, (word) => {
      if (FUNCTIONS.has(word)) return word === "cosec" ? "\\operatorname{cosec} " : `\\${word} `;
      return / |^[a-z]{4,}$/.test(word) ? `\\text{${word}}` : word;
    });
  for (let at = s.search(/[√^]\(/); at >= 0; at = s.search(/[√^]\(/)) {
    const end = closingBracket(s, at + 1);
    if (end < 0) break;
    s = `${s.slice(0, at)}${s[at] === "√" ? "\\sqrt" : "^"}{${s.slice(at + 2, end)}}${s.slice(end + 1)}`;
  }
  return s.replace(/√\s*(\d+(?:\.\d+)?|\p{L})/gu, "\\sqrt{$1}").replace(/([\^_])([-−+]?\d+)/g, "$1{$2}");
}

/**
 * What to put in the text for a formula. Outside a formula it gets its dollar signs, or becomes plain characters when that
 * loses nothing (x²). Inside one it goes in as it is, because dollar signs within dollar signs would break both.
 */
export function formulaToInsert(tex: string, inside: boolean, nextChar = ""): string {
  if (inside) return tex;
  const simple = simpleFormula(tex);
  if (simple !== null) return simple;
  return `$${tex}$${/\d/.test(nextChar) ? " " : ""}`; // "$x$5" would read as money
}
