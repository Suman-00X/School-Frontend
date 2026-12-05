/* AUD-081: a page whose code is gone after a release */
import { test } from "vitest";
import assert from "node:assert/strict";
import { isChunkLoadError, reloadForNewVersion } from "@/common/errors/chunks";

test("recognises failed page loads in every browser, and nothing else", () => {
  assert.ok(
    isChunkLoadError(new TypeError("Failed to fetch dynamically imported module: https://x/assets/InvoicesPage-a1.js"))
  );
  assert.ok(isChunkLoadError(new TypeError("error loading dynamically imported module")));
  assert.ok(isChunkLoadError(new TypeError("Importing a module script failed.")));
  assert.ok(!isChunkLoadError(new TypeError("e.trim is not a function")));
});

test("reloads once, not again within a minute, and never offline", () => {
  const store = new Map<string, string>();
  let reloads = 0;
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v)
    },
    window: { location: { reload: () => void reloads++ } }
  });
  Object.defineProperty(globalThis, "navigator", { value: { onLine: false }, configurable: true });
  assert.equal(reloadForNewVersion(), false);
  assert.equal(reloads, 0);
  Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
  assert.equal(reloadForNewVersion(), true);
  assert.equal(reloadForNewVersion(), false);
  assert.equal(reloads, 1);
});
