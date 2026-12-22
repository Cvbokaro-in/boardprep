import assert from "node:assert/strict";
import test from "node:test";
import { clearClientCache, getCached, setCacheScope, setCached, swrFetch } from "../src/lib/clientCache.ts";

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
