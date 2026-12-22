/*
 * TEMPORARY: any email ending in @boardprep.local signs in as a student at once: no code, no database row, any reg. no.
 * The email itself is the token, so while this exists anyone who knows about it can use the student side of the site.
 *
 * To remove it: delete this file and tests/testLogin.test.mts (also from "test" in package.json), then every use of
 * isTestEmail (lib/auth.ts, lib/apiAuth.ts, config/supabaseAdmin.ts, services/doubtService.ts) and the note in docs/security.md.
 */
export const isTestEmail = (value: string) => /^[!-?A-~]+@boardprep\.local$/i.test(value);
