import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { clientIp, clientIpAddress } from "../src/lib/clientIp.ts";
import { clearMemoryLimits, hashKey, memoryLimit } from "../src/lib/rateLimit.ts";

const T0 = 600_000 * 1000; // the start of a 10 minute window
beforeEach(() => {
  clearMemoryLimits();
  for (const k of ["VERCEL", "RAILWAY_ENVIRONMENT", "RAILWAY_PROJECT_ID"]) delete process.env[k];
});

test("allows the limit, then refuses with a wait", () => {
  for (let i = 0; i < 5; i++) assert.equal(memoryLimit("a", 5, 600, T0 + i).ok, true);
  const refused = memoryLimit("a", 5, 600, T0 + 10);
  assert.equal(refused.ok, false);
  assert.equal(refused.retryAfter, 720, "the rest of this window, plus a fifth of the next for one call to fade");
  assert.equal(memoryLimit("a", 5, 600, T0 + 10 + 719_000).ok, false);
  assert.equal(memoryLimit("a", 5, 600, T0 + 10 + 720_000).ok, true, "Retry-After is exactly long enough");
  assert.equal(memoryLimit("b", 5, 600, T0 + 10).ok, true, "keys are independent");
});

test("the window slides instead of resetting at once", () => {
  for (let i = 0; i < 5; i++) memoryLimit("a", 5, 600, T0);
  const early = memoryLimit("a", 5, 600, T0 + 600_000);
  assert.equal(early.ok, false, "a new window does not hand out five more straight away");
  assert.equal(memoryLimit("a", 5, 600, T0 + 600_000 + early.retryAfter * 1000).ok, true, "Retry-After is long enough");
  assert.equal(memoryLimit("a", 5, 600, T0 + 3 * 600_000).ok, true);
});

const ip = (h: Record<string, string>) => clientIp(new Headers(h));
const address = (h: Record<string, string>) => clientIpAddress(new Headers(h));

test("a spoofed X-Forwarded-For prefix is ignored", () => {
  assert.equal(ip({ "x-forwarded-for": "1.1.1.1, 203.0.113.9" }), "203.0.113.9");
  assert.equal(ip({ "x-forwarded-for": "1.1.1.1, 203.0.113.9, 172.18.0.4" }), "203.0.113.9", "private proxy hops are skipped");
  assert.equal(ip({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "203.0.113.9" }), "203.0.113.9", "x-real-ip needs a known host");
});

test("uses X-Real-IP on Vercel, and copes with odd values", () => {
  process.env.VERCEL = "1";
  assert.equal(ip({ "x-real-ip": "198.51.100.7", "x-forwarded-for": "1.1.1.1" }), "198.51.100.7");
  delete process.env.VERCEL;
  assert.equal(ip({ "x-forwarded-for": "203.0.113.9:4711" }), "203.0.113.9");
  assert.equal(ip({ "x-forwarded-for": "::ffff:203.0.113.9" }), "203.0.113.9");
  assert.equal(ip({ "x-forwarded-for": "<script>" }), "unknown");
  assert.equal(ip({}), "unknown");
});

test("IPv6 visitors are counted per /64", () => {
  const a = ip({ "x-forwarded-for": "2001:db8:1:2:aaaa::1" });
  assert.equal(a, ip({ "x-forwarded-for": "2001:0db8:0001:0002:ffff:1:2:3" }));
  assert.notEqual(a, ip({ "x-forwarded-for": "2001:db8:1:3::1" }));
});

test("login audit addresses retain the full IPv6 client address", () => {
  assert.equal(address({ "x-forwarded-for": "2001:db8:1:2:aaaa::1" }), "2001:db8:1:2:aaaa::1");
});

test("hashKey hides the value", () => {
  assert.match(hashKey("name@school.com"), /^[0-9a-f]{32}$/);
});
