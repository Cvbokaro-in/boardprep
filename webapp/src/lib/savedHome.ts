import { ADMIN_HOME, STUDENT_HOME, TEACHER_HOME, homeForRole } from "@/lib/routes";

/*
 * Which dashboard this browser last signed in to, so the public pages can offer the way back without asking the server.
 * It is only a link. The dashboard itself still checks who is signed in.
 */
const KEY = "boardprep.home";
const HOMES: readonly string[] = [STUDENT_HOME, TEACHER_HOME, ADMIN_HOME];

export function rememberHome(role: string) {
  try {
    localStorage.setItem(KEY, homeForRole(role));
  } catch {
    /* storage unavailable */
  }
}

export function forgetHome() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}

export function savedHome(): string | null {
  try {
    const home = localStorage.getItem(KEY);
    return home && HOMES.includes(home) ? home : null;
  } catch {
    return null;
  }
}
