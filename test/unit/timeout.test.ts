/* AUD-027 (API-016): a call that gets no answer fails after its time limit */
import { test } from "node:test";
import assert from "node:assert/strict";
import { RequestTimeoutError } from "@/common/api/errors";
import { deadline, LONG_REQUEST_TIMEOUT_MS, REQUEST_TIMEOUT_MS } from "@/common/api/timeout";

/* A fetch that never answers: it only ends when its signal aborts */
const stalledFetch = (signal: AbortSignal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason ?? new Error("aborted"))));

test("defaults: 30 s, 120 s for long calls", () => {
  assert.equal(REQUEST_TIMEOUT_MS, 30_000);
  assert.equal(LONG_REQUEST_TIMEOUT_MS, 120_000);
});

test("a stalled call rejects with RequestTimeoutError when the time is up", async () => {
  const limit = deadline("POST", 30);
  const started = Date.now();
  await assert.rejects(
    stalledFetch(limit.signal).catch(err => {
      throw limit.explain(err);
    }),
    (err: unknown) => err instanceof RequestTimeoutError && err.write
  );
  assert.ok(Date.now() - started >= 25);
});

test("the caller's own abort is passed on, not turned into a timeout", async () => {
  const outer = new AbortController();
  const limit = deadline("GET", 10_000, outer.signal);
  setTimeout(() => outer.abort(new Error("unmounted")), 5);
  await assert.rejects(
    stalledFetch(limit.signal).catch(err => {
      throw limit.explain(err);
    }),
    (err: unknown) => err instanceof Error && err.message === "unmounted"
  );
});
