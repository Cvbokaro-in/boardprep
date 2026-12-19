import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { createChallenge, verifyHuman } from "../src/config/humanCheck.ts";
import { fits, PARTS, sha256Head } from "../src/lib/pow.ts";

function solve({ id, exp, sig }: ReturnType<typeof createChallenge>) {
  const answers = Array.from({ length: PARTS }, (_, part) => {
    let n = 0;
    while (!fits(id, part, n)) n++;
    return n;
  });
  return `${id}.${exp}.${sig}.${answers.join("-")}`;
}

test("the small SHA-256 matches Node's", () => {
  for (const text of ["", "abc", "a".repeat(55), "0123456789abcdef0123456789abcdef.7.123456"]) {
    assert.equal(sha256Head(text), createHash("sha256").update(text).digest().readUInt32BE(0), text);
  }
});

test("a solved puzzle works once", async () => {
  const proof = solve(createChallenge());
  assert.equal((await verifyHuman(proof)).ok, true);
  assert.equal((await verifyHuman(proof)).ok, false, "not twice");
});

test("missing, wrong, forged and expired answers are refused", async () => {
  const c = createChallenge();
  const good = solve(c);
  assert.equal((await verifyHuman(undefined)).ok, false);
  assert.equal((await verifyHuman(`${c.id}.${c.exp}.${c.sig}.${Array(PARTS).fill(0).join("-")}`)).ok, false);
  assert.equal((await verifyHuman(good.replace(/-\d+$/, ""))).ok, false, "a part is missing");
  assert.equal((await verifyHuman(solve({ ...c, sig: "0".repeat(64) }))).ok, false, "not signed by us");
  assert.equal((await verifyHuman(solve({ ...c, exp: c.exp + 1 }))).ok, false, "expiry changed");
  assert.equal((await verifyHuman(good, c.exp + 1)).ok, false, "too old");
});
