"use client";

import MathText from "@/components/MathText";
import { MathInput } from "@/components/teacher/MathField";
import { plainMath } from "@/lib/mathText";
import { useEffect, useRef, useState } from "react";

/*
 * Shown after a question paper is scanned when some questions had no answer marked on the paper. The teacher picks the
 * correct option (MCQ) or types the model answer (subjective). The AI's guess, when it has one, is offered as a
 * suggestion the teacher must accept on purpose: it is never filled in silently.
 */

export type AnswerAskItem = {
  uid: string;
  num: number;
  type: "mcq" | "short-answer";
  text: string;
  marks: number;
  options: string[];
  unclear?: boolean;
  suggestedOptionIndex?: number;
  suggestedAnswer?: string;
};

export type GivenAnswer = { correctOptionIndex?: number; sampleAnswer?: string };

export default function ScanAnswerDialog({
  items,
  onSave,
  onLater,
}: {
  items: AnswerAskItem[];
  onSave: (answers: Record<string, GivenAnswer>) => void;
  onLater: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, GivenAnswer>>({});
  const headRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onLater();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onLater]);

  const isAnswered = (it: AnswerAskItem) => {
    const a = answers[it.uid];
    return it.type === "mcq" ? (a?.correctOptionIndex ?? -1) >= 0 : Boolean(a?.sampleAnswer?.trim());
  };
  const done = items.filter(isAnswered).length;
  const set = (uid: string, a: GivenAnswer) => setAnswers((prev) => ({ ...prev, [uid]: a }));

  return (
    <div className="modal-wrap scan-ask-wrap" onMouseDown={(e) => e.target === e.currentTarget && onLater()}>
      <form
        className="card modal scan-ask"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-ask-title"
        onSubmit={(e) => {
          e.preventDefault();
          const picked = Object.fromEntries(items.filter(isAnswered).map((it) => [it.uid, answers[it.uid]]));
          onSave(picked);
        }}
      >
        <header className="scan-ask-head">
          <h2 id="scan-ask-title" ref={headRef} tabIndex={-1}>
            {items.length === 1 ? "1 question needs an answer" : `${items.length} questions need an answer`}
          </h2>
          <p className="muted">
            The paper did not have these answers marked. Choose or type the correct answer for each one. Students are
            marked against what you set here.
          </p>
        </header>

        <ol className="scan-ask-list">
          {items.map((it) => {
            const a = answers[it.uid] ?? {};
            const hasSug =
              it.type === "mcq"
                ? it.suggestedOptionIndex != null && it.suggestedOptionIndex >= 0
                : Boolean(it.suggestedAnswer);
            return (
              <li key={it.uid} className={`scan-ask-item${isAnswered(it) ? " is-done" : ""}`}>
                <div className="scan-ask-meta">
                  <span>Question {it.num}</span>
                  <span className="tch-tag low">{it.type === "mcq" ? "MCQ" : "Subjective"}</span>
                  <span className="muted">{it.marks} mark{it.marks === 1 ? "" : "s"}</span>
                  {it.unclear && <span className="tch-tag mid">Check the wording</span>}
                </div>
                <p className="scan-ask-q"><MathText text={it.text} /></p>

                {it.type === "mcq" ? (
                  <div className="scan-ask-opts" role="radiogroup" aria-label={`Correct option for question ${it.num}`}>
                    {it.options.map((opt, i) => {
                      const on = a.correctOptionIndex === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          aria-label={`${String.fromCharCode(65 + i)}: ${plainMath(opt)}`}
                          className={`scan-ask-opt${on ? " is-on" : ""}`}
                          onClick={() => set(it.uid, { correctOptionIndex: i })}
                        >
                          <b>{String.fromCharCode(65 + i)}</b>
                          <span><MathText text={opt} /></span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <MathInput
                    id={`ask-ans-${it.uid}`}
                    rows={3}
                    label={`Model answer for question ${it.num}`}
                    placeholder="Type the model answer. The AI marks students' answers against it."
                    value={a.sampleAnswer ?? ""}
                    onValue={(sampleAnswer) => set(it.uid, { sampleAnswer })}
                  />
                )}

                {hasSug && !isAnswered(it) && (
                  <div className="scan-ask-sug">
                    <span>
                      AI suggests:{" "}
                      <b>
                        <MathText
                          text={
                            it.type === "mcq"
                              ? `${String.fromCharCode(65 + (it.suggestedOptionIndex as number))}. ${it.options[it.suggestedOptionIndex as number]}`
                              : it.suggestedAnswer ?? ""
                          }
                        />
                      </b>
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() =>
                        set(
                          it.uid,
                          it.type === "mcq"
                            ? { correctOptionIndex: it.suggestedOptionIndex }
                            : { sampleAnswer: it.suggestedAnswer }
                        )
                      }
                    >
                      Use this
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <footer className="scan-ask-foot">
          <span className="muted" aria-live="polite">
            {done} of {items.length} answered
          </span>
          <div className="row" style={{ gap: "0.5rem" }}>
            <button type="button" className="btn btn-ghost" onClick={onLater}>
              Fill in later
            </button>
            <button type="submit" className="btn btn-primary" disabled={done === 0}>
              {done === 0 || done === items.length ? "Save answers" : `Save ${done} answer${done === 1 ? "" : "s"}`}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
