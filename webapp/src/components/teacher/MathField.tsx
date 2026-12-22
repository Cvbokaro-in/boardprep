"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import Icon from "@/components/Icon";
import MathText from "@/components/MathText";
import { formulaToInsert, insideFormula, needsMathPreview, plainMath, toFormula } from "@/lib/mathText";

type Blank = { name: string; start?: string; hint?: string };
/** A formula with blanks. The teacher fills ordinary boxes and sees it drawn; nobody has to write the code. */
type Shape = { name: string; face: string; blanks: Blank[]; build: (parts: string[]) => string; square?: boolean };

const bracket = (s: string) => (/^(?:\d+|\p{L}|\([^()]*\)|\\sqrt\{[^{}]*\})$/u.test(s) ? s : `(${s})`);
const SHAPES: Shape[] = [
  { name: "Fraction", face: "$\\frac{a}{b}$", blanks: [{ name: "Top", hint: "x + 1" }, { name: "Bottom", hint: "2" }], build: ([a, b]) => `\\frac{${a}}{${b}}` },
  { name: "Power", face: "$x^{n}$", blanks: [{ name: "Number or letter", hint: "x" }, { name: "Power", hint: "2" }], build: ([a, b]) => `${bracket(a)}^{${b}}` },
  { name: "Square root", face: "$\\sqrt{x}$", blanks: [{ name: "Under the root", hint: "x + 5" }], build: ([a]) => `\\sqrt{${a}}` },
  { name: "Other root", face: "$\\sqrt[n]{x}$", blanks: [{ name: "Root", hint: "3" }, { name: "Under the root", hint: "27" }], build: ([a, b]) => `\\sqrt[${a}]{${b}}` },
  { name: "Subscript", face: "$x_{n}$", blanks: [{ name: "Letter", hint: "x" }, { name: "Below", hint: "1" }], build: ([a, b]) => `${a}_{${b}}` },
  { name: "Integral", face: "$\\int_{a}^{b}$", blanks: [{ name: "From", hint: "0" }, { name: "To", hint: "1" }, { name: "Function", hint: "x^2" }, { name: "Variable", start: "x" }], build: ([a, b, f, x]) => `\\int_{${a}}^{${b}} ${f}\\,d${x}` },
  { name: "Sum", face: "$\\sum_{i}^{n}$", blanks: [{ name: "From", hint: "i = 1" }, { name: "To", hint: "n" }, { name: "Each term", hint: "i^2" }], build: ([a, b, f]) => `\\sum_{${a}}^{${b}} ${f}` },
  { name: "Limit", face: "$\\lim_{x→0}$", blanks: [{ name: "As", hint: "x → 0", start: "x → 0" }, { name: "Of", hint: "x + 1" }], build: ([a, f]) => `\\lim_{${a}} ${f}` },
  { name: "Vector", face: "$\\vec{a}$", blanks: [{ name: "Letter", hint: "a" }], build: ([a]) => `\\vec{${a}}` },
  { name: "Bar on top", face: "$\\bar{x}$", blanks: [{ name: "Letter", hint: "x" }], build: ([a]) => `\\overline{${a}}` },
  { name: "Modulus", face: "$|x|$", blanks: [{ name: "Between the bars", hint: "x − 2" }], build: ([a]) => `\\left|${a}\\right|` },
  { name: "Matrix", face: "$\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}$", square: true, blanks: ["Top left", "Top right", "Bottom left", "Bottom right"].map((name) => ({ name })), build: ([a, b, c, d]) => `\\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{bmatrix}` },
];

const SIGNS: Record<string, [sign: string, name: string][]> = {
  Signs: [
    ["²", "Squared"], ["³", "Cubed"], ["×", "Times"], ["÷", "Divided by"], ["±", "Plus or minus"], ["−", "Minus"], ["=", "Equals"], ["≠", "Not equal to"],
    ["≤", "Less than or equal to"], ["≥", "Greater than or equal to"], ["≈", "About equal to"], ["∞", "Infinity"], ["∴", "Therefore"], ["∵", "Because"], ["→", "Arrow"], ["⇒", "Implies"],
  ],
  Greek: [
    ["π", "Pi"], ["θ", "Theta"], ["α", "Alpha"], ["β", "Beta"], ["γ", "Gamma"], ["δ", "Delta"], ["λ", "Lambda"], ["μ", "Mu"],
    ["σ", "Sigma"], ["ρ", "Rho"], ["φ", "Phi"], ["ω", "Omega"], ["Δ", "Capital delta"], ["Σ", "Capital sigma"], ["Ω", "Capital omega"], ["ε", "Epsilon"],
  ],
  Shapes: [
    ["°", "Degrees"], ["∠", "Angle"], ["△", "Triangle"], ["∥", "Parallel to"], ["⊥", "Perpendicular to"], ["≅", "Congruent to"], ["∼", "Similar to"], ["′", "Prime"],
    ["∈", "Belongs to"], ["∉", "Does not belong to"], ["⊂", "Subset of"], ["∪", "Union"], ["∩", "Intersection"], ["∅", "Empty set"], ["∀", "For all"], ["∃", "There exists"],
  ],
};
const TABS = ["Formulas", ...Object.keys(SIGNS)];

type TextBox = HTMLInputElement | HTMLTextAreaElement;
const isTextBox = (el: unknown): el is TextBox => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === "text");

/** Maths signs and formulas for the question they sit in. They go where the cursor last was in any box of that question. */
export function MathKeys({ scopeId, firstFieldId }: { scopeId: string; firstFieldId: string }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false); // the signs are only built once someone asks for them
  const [tab, setTab] = useState(0);
  const [shape, setShape] = useState<Shape | null>(null);
  const [target, setTarget] = useState("");
  const place = useRef<{ id: string; start: number; end: number } | null>(null);
  const panelId = useId();

  // Says where a sign will go as soon as another box of this question is clicked.
  useEffect(() => {
    const question = document.getElementById(scopeId);
    if (!open || !question) return;
    const show = (e: Event) => {
      const name = e.target instanceof HTMLElement && e.target.dataset.maths;
      if (name) setTarget(name);
    };
    question.addEventListener("focusin", show);
    return () => question.removeEventListener("focusin", show);
  }, [open, scopeId]);

  /** Notes the box and the cursor. The box may be swapped for its drawn version later, so this keeps its id, not the element. */
  function remember(el: Element | null) {
    if (!(el instanceof HTMLElement) || !el.dataset.maths || !document.getElementById(scopeId)?.contains(el)) return;
    if (isTextBox(el)) place.current = { id: el.id, start: el.selectionStart ?? el.value.length, end: el.selectionEnd ?? el.value.length };
    else if (place.current?.id !== el.id) place.current = { id: el.id, start: Infinity, end: Infinity };
    setTarget(el.dataset.maths);
  }

  function openBox(id: string): TextBox | null {
    const el = document.getElementById(id);
    if (el instanceof HTMLButtonElement) flushSync(() => el.click()); // showing drawn maths: open the text first
    const box = document.getElementById(id);
    return isTextBox(box) ? box : null;
  }

  function insert(what: (inside: boolean, next: string) => string) {
    const spot = place.current && document.getElementById(place.current.id) ? place.current : { id: firstFieldId, start: Infinity, end: Infinity };
    const box = openBox(spot.id);
    if (!box) return;
    const start = Math.min(spot.start, box.value.length);
    const end = Math.min(spot.end, box.value.length);
    box.focus();
    box.setRangeText(what(insideFormula(box.value, start), box.value[end] ?? ""), start, end, "end");
    const after = box.selectionStart ?? start;
    box.dispatchEvent(new Event("input", { bubbles: true })); // tells React the text changed
    box.setSelectionRange(after, after);
    place.current = { id: spot.id, start: after, end: after };
    setTarget(box.dataset.maths ?? "");
    box.classList.remove("math-landed");
    void box.offsetWidth; // restarts the highlight when two signs go in quickly
    box.classList.add("math-landed");
  }

  return (
    <div
      className={`math-keys${open ? " is-open" : ""}`}
      onPointerDownCapture={() => remember(document.activeElement)}
      onFocusCapture={(e: FocusEvent) => remember(e.relatedTarget as Element | null)}
    >
      <button
        type="button"
        className="math-keys-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          setSeen(true);
          setOpen(!open);
        }}
      >
        <span className="math-keys-mark" aria-hidden="true"><MathText text="√x" /></span>
        Maths signs
        <Icon name="chevron" size={14} />
      </button>
      <div className="math-panel" id={panelId} inert={!open}>
        <div className="math-panel-clip">
          {seen && (
            <div className="math-panel-in">
              <div className="math-panel-top">
                <div className="math-tabs" role="group" aria-label="Kinds of maths signs" style={{ "--at": tab } as React.CSSProperties}>
                  {TABS.map((name, i) => (
                    <button key={name} type="button" aria-pressed={i === tab} onMouseDown={(e) => e.preventDefault()} onClick={() => { setTab(i); setShape(null); }}>
                      {name}
                    </button>
                  ))}
                </div>
                <span className="math-goes" aria-live="polite">Goes into <b>{target || "the question"}</b></span>
              </div>

              {shape ? (
                <ShapeForm
                  key={shape.name}
                  shape={shape}
                  onBack={() => setShape(null)}
                  onInsert={(tex) => {
                    insert((inside, next) => formulaToInsert(tex, inside, next));
                    setShape(null);
                  }}
                />
              ) : tab === 0 ? (
                <div key="shapes" className="math-tiles is-shapes" role="group" aria-label="Formulas">
                  {SHAPES.map((s, i) => (
                    <button key={s.name} type="button" style={{ "--i": i } as React.CSSProperties} onClick={() => setShape(s)}>
                      <span className="math-face" aria-hidden="true"><MathText text={s.face} /></span>
                      <small>{s.name}</small>
                    </button>
                  ))}
                </div>
              ) : (
                <div key={tab} className="math-tiles" role="group" aria-label={TABS[tab]}>
                  {SIGNS[TABS[tab]].map(([sign, name], i) => (
                    <button key={sign} type="button" title={name} aria-label={name} style={{ "--i": i } as React.CSSProperties} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(() => sign)}>
                      {sign === "²" || sign === "³" ? <span aria-hidden="true">x{sign}</span> : sign}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ShapeForm({ shape, onBack, onInsert }: { shape: Shape; onBack: () => void; onInsert: (tex: string) => void }) {
  const [values, setValues] = useState(() => shape.blanks.map((b) => b.start ?? ""));
  const first = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLDivElement>(null);
  const id = useId();
  const ready = values.every((v) => v.trim());
  // Blanks that are still empty are drawn as small boxes, so the shape is visible from the start.
  const drawn = `$${shape.build(values.map((v) => toFormula(v) || "\\square"))}$`;

  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    form.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }, []);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onBack();
    } else if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
      e.preventDefault(); // never sends the whole test
      if (ready) onInsert(shape.build(values.map(toFormula)));
      else [...e.currentTarget.querySelectorAll("input")].find((input) => !input.value.trim())?.focus();
    }
  }

  return (
    <div ref={form} className="math-form" role="group" aria-label={shape.name} onKeyDown={onKeyDown}>
      <div className={`math-blanks${shape.square ? " is-square" : ""}`}>
        {shape.blanks.map((b, i) => (
          <div key={b.name}>
            <label htmlFor={`${id}${i}`}>{b.name}</label>
            <input
              id={`${id}${i}`}
              ref={i === 0 ? first : undefined}
              className="tch-input"
              type="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={b.hint && `like ${b.hint}`}
              value={values[i]}
              onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))}
            />
          </div>
        ))}
      </div>
      <div className="math-drawn" role="img" aria-label={`Preview: ${plainMath(drawn)}`}>
        <MathText text={drawn} />
      </div>
      <div className="math-form-foot">
        <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => onInsert(shape.build(values.map(toFormula)))}>
          Add {shape.name.toLowerCase()}
        </button>
      </div>
    </div>
  );
}

type MathInputProps = {
  id: string;
  value: string;
  onValue: (value: string) => void;
  /** Rows of a text area. Without it this is a one-line box. */
  rows?: number;
  className?: string;
  placeholder?: string;
  label?: string;
};

/**
 * A text box that shows real maths. While nobody is typing in it, fractions and powers are drawn as students see them; a click
 * opens the text itself, with the drawn version underneath. Text without maths is an ordinary box all the time.
 */
export function MathInput({ id, value, onValue, rows, className = "", placeholder, label }: MathInputProps) {
  const [editing, setEditing] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const maths = needsMathPreview(value);

  useEffect(() => () => clearTimeout(closing.current), []);

  if (maths && !editing) {
    return (
      <button type="button" id={id} data-maths={label ?? "the question"} className={`tch-input math-shown ${className}`} title="Click to edit" aria-label={`${label ?? "Text"}: ${plainMath(value)}. Edit`} onClick={() => setEditing(true)}>
        <MathText text={value} />
      </button>
    );
  }
  const shared = {
    id,
    value,
    placeholder,
    className: `tch-input ${className}`,
    "aria-label": label,
    "data-maths": label ?? "the question",
    // Only when it was opened from the drawn version, never just because the page loaded.
    autoFocus: editing,
    onFocus: () => {
      clearTimeout(closing.current);
      setEditing(true);
    },
    // A moment later, so the page does not move under a button that is being pressed.
    onBlur: () => {
      closing.current = setTimeout(() => setEditing(false), 180);
    },
  };
  return (
    <>
      {rows ? <textarea {...shared} rows={rows} onChange={(e) => onValue(e.target.value)} /> : <input {...shared} type="text" onChange={(e) => onValue(e.target.value)} />}
      {maths && (
        <span className="math-preview">
          <small>Students see</small>
          <MathText text={value} />
        </span>
      )}
      {rows && maths && /\$[^$]*\\/.test(value) && <small className="math-note">The part between the $ signs is the formula. Keep both $ signs when you edit it.</small>}
    </>
  );
}
