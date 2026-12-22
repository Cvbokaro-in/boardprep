import "server-only";
import "./rootEnv.ts";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { rateLimit } from "../lib/rateLimit.ts";
import { fits, PARTS } from "../lib/pow.ts";

/*
 * The invisible bot check on sign-in. Nothing to sign up for and no keys to add: the server hands out a signed puzzle, the browser
 * solves it in the background, and the server checks the answer. One puzzle is good for one request and for ten minutes.
 *
 * What it does: makes every attempt cost a real browser's worth of work, and stops simple scripts that just post to the API.
 * What it does not do: recognise a determined attacker, who can solve puzzles too. The rate limits are what cap those.
 */
const TTL_MS = 10 * 60 * 1000;
const PROCESS_SECRET = randomBytes(32).toString("hex");

/** Every server instance must agree on the secret, so it is derived from one the server already has. */
function secret() {
  const base = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.ADMIN_SESSION_SECRET || PROCESS_SECRET).trim();
  return createHmac("sha256", base).update("boardprep.human-check.v1").digest();
}
const sign = (id: string, exp: number) => createHmac("sha256", secret()).update(`${id}.${exp}`).digest("hex");

export function createChallenge(now = Date.now()) {
  const id = randomBytes(16).toString("hex");
  const exp = now + TTL_MS;
  return { id, exp, sig: sign(id, exp) };
}

export type HumanResult = { ok: true } | { ok: false; status: number; error: string };
const FAILED: HumanResult = { ok: false, status: 403, error: "The security check did not finish. Reload the page and try again." };

/** `proof` is "<id>.<exp>.<sig>.<answer>-<answer>-…", made by components/useHumanCheck.ts. */
export async function verifyHuman(proof: unknown, now = Date.now()): Promise<HumanResult> {
  if (typeof proof !== "string" || proof.length > 300) return FAILED;
  const match = /^([0-9a-f]{32})\.(\d{13})\.([0-9a-f]{64})\.(\d{1,9}(?:-\d{1,9})*)$/.exec(proof);
  if (!match) return FAILED;
  const [, id, expText, sig, answerText] = match;
  const exp = Number(expText);
  if (exp < now || exp > now + TTL_MS) return FAILED;
  if (!timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(sign(id, exp), "hex"))) return FAILED;
  const answers = answerText.split("-").map(Number);
  if (answers.length !== PARTS || !answers.every((answer, part) => fits(id, part, answer))) return FAILED;
  // Each puzzle counts once. The window is twice its life, so it cannot come back when the window slides.
  return (await rateLimit(`human:${id}`, 1, (2 * TTL_MS) / 1000)).ok ? { ok: true } : FAILED;
}
