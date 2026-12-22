import { applyTheme, type BoardPrepTheme } from "@/lib/theme";

type ViewTransitionDocument = Document & { startViewTransition?: (update: () => void) => unknown };

/** False for people who asked for less motion, and in lite mode. */
const canAnimate = () =>
  document.documentElement.dataset.lite !== "1" && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/*
 * Switches the theme with the new one opening as a circle out of the button that was pressed. Browsers without View Transitions
 * get a soft colour fade instead. The animation itself is in styles/globals.css.
 */
export function switchTheme(next: BoardPrepTheme, from: Element | null) {
  const root = document.documentElement;
  const apply = () => void applyTheme(next, { persist: true, broadcast: true });
  if (!canAnimate()) return apply();

  const doc = document as ViewTransitionDocument;
  if (typeof doc.startViewTransition !== "function") {
    root.classList.add("theme-switching");
    apply();
    window.setTimeout(() => root.classList.remove("theme-switching"), 700);
    return;
  }
  const box = from?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : window.innerWidth - 44;
  const y = box ? box.top + box.height / 2 : window.innerHeight - 44;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  root.style.setProperty("--theme-x", `${x}px`);
  root.style.setProperty("--theme-y", `${y}px`);
  root.style.setProperty("--theme-r", `${radius}px`);
  doc.startViewTransition(apply);
}
