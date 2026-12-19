/*
 * The puzzle behind the sign-in bot check, shared by the browser (which solves it) and the server (which only checks it).
 * For each part, find a number so that SHA-256("<id>.<part>.<number>") starts with DIFFICULTY zero bits. Several small parts instead of
 * one big one keep the waiting time even. Written in plain JavaScript because crypto.subtle is missing on http:// addresses,
 * such as a phone opening the dev server over Wi-Fi.
 */
export const PARTS = 8;
export const DIFFICULTY = 13; // about 65,000 hashes in all: a fraction of a second on a phone

const K = new Uint32Array(64);
const H0 = new Uint32Array(8);
{
  // The SHA-256 constants: fractional parts of the square and cube roots of the first primes.
  const frac = (x: number) => ((x - Math.floor(x)) * 0x100000000) | 0;
  let found = 0;
  for (let n = 2; found < 64; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    if (found < 8) H0[found] = frac(Math.sqrt(n));
    K[found++] = frac(Math.cbrt(n));
  }
}

const W = new Uint32Array(64);

/** The first 32 bits of SHA-256 for an ASCII text of at most 55 characters (one block). */
export function sha256Head(text: string): number {
  W.fill(0, 0, 16);
  const len = text.length;
  for (let i = 0; i < len; i++) W[i >> 2] |= text.charCodeAt(i) << (24 - (i & 3) * 8);
  W[len >> 2] |= 0x80 << (24 - (len & 3) * 8);
  W[15] = len * 8;
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15];
    const b = W[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    W[i] = W[i - 16] + s0 + W[i - 7] + s1;
  }
  let a = H0[0] | 0, b = H0[1] | 0, c = H0[2] | 0, d = H0[3] | 0;
  let e = H0[4] | 0, f = H0[5] | 0, g = H0[6] | 0, h = H0[7] | 0;
  for (let i = 0; i < 64; i++) {
    const s1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + s1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const s0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0;
    d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  return (H0[0] + a) >>> 0;
}

export const fits = (id: string, part: number, answer: number) =>
  sha256Head(`${id}.${part}.${answer}`) >>> (32 - DIFFICULTY) === 0;
