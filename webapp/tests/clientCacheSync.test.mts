import assert from "node:assert/strict";
import test from "node:test";
import {
  clearClientCache,
  getCached,
  invalidateClientCache,
  setCacheScope,
  setCached,
  swrFetch,
} from "../src/lib/clientCache.ts";

test("swrFetch: waits for fresh data when cached screens have no update callback", async () => {
  clearClientCache();
  setCacheScope("client-cache-sync-test");
  setCached("sync:item", { version: 1 });
  let fetchCount = 0;

  const first = await swrFetch("sync:item", async () => ({ version: ++fetchCount + 1 }));
  const second = await swrFetch("sync:item", async () => ({ version: ++fetchCount + 1 }));

  assert.deepEqual(first, { version: 2 });
  assert.deepEqual(second, { version: 2 });
  assert.equal(fetchCount, 1);
  assert.deepEqual(getCached("sync:item"), { version: 2 });
});

test("invalidating a pending cache request makes its callers use the replacement result", async () => {
  clearClientCache();
  setCacheScope("client-cache-invalidation-test");

  let resolveOld!: (value: { version: number }) => void;
  let oldStarted = false;
  const oldRequest = swrFetch(
    "admin:storage:all",
    () => {
      if (oldStarted) return Promise.resolve({ version: 2 });
      oldStarted = true;
      return new Promise<{ version: number }>((resolve) => {
        resolveOld = resolve;
      });
    },
    { forceNetwork: true }
  );

  invalidateClientCache("admin:storage:");
  const freshRequest = swrFetch(
    "admin:storage:all",
    async () => ({ version: 2 }),
    { forceNetwork: true }
  );

  assert.deepEqual(await freshRequest, { version: 2 });
  resolveOld({ version: 1 });
  assert.deepEqual(await oldRequest, { version: 2 });
  assert.deepEqual(getCached("admin:storage:all"), { version: 2 });
});
