export const THEME_STORAGE_KEY = "boardprep.theme";
export const THEME_CHANGE_EVENT = "boardprep:theme-change";

export type BoardPrepTheme = "dark" | "light";

export function getSavedTheme(): BoardPrepTheme | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* storage unavailable */
  }
  return null;
}

export function getSystemTheme(): BoardPrepTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "dark";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(): BoardPrepTheme {
  return getSavedTheme() ?? getSystemTheme();
}

export function applyTheme(
  theme: BoardPrepTheme,
  options: { persist?: boolean; broadcast?: boolean } = {},
): BoardPrepTheme {
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
  }

  if (options.persist && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* storage unavailable */
    }
  }

  if (options.broadcast && typeof document !== "undefined") {
    document.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { theme } }));
  }

  return theme;
}
