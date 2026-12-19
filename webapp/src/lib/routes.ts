/*
 * Where each role lands after signing in. The admin and teacher areas live at unlisted paths (/CVBKadmin and /professor),
 * so every redirect goes through here instead of building "/<role>/dashboard" by hand. The paths are not a lock: every
 * page and API route still checks the signed-in role. If you rename a path, rename its folder under src/app too.
 */
export const ADMIN_HOME = "/CVBKadmin";
export const TEACHER_HOME = "/professor/dashboard";
export const STUDENT_HOME = "/student/dashboard";

export function homeForRole(role: string | null | undefined): string {
  if (role === "admin") return ADMIN_HOME;
  if (role === "teacher") return TEACHER_HOME;
  return STUDENT_HOME;
}
