import katex from "katex";
import "katex/dist/katex.min.css";

const cache = new Map<string, string | null>();

/** The formula as HTML, or null when it is not valid maths code (the caller then shows it as plain characters). */
export function drawFormula(tex: string, display: boolean): string | null {
  const key = `${display ? "d" : "i"}${tex}`;
  let html = cache.get(key);
  if (html === undefined) {
    try {
      html = katex.renderToString(/\\(?:frac|int|sum|lim|prod)\b/.test(tex) && !display ? `\\displaystyle ${tex}` : tex, {
        displayMode: display,
        throwOnError: true,
        strict: "ignore",
        trust: false,
        maxSize: 10,
        maxExpand: 500,
      });
    } catch {
      html = null;
    }
    if (cache.size > 500) cache.clear();
    cache.set(key, html);
  }
  return html;
}
