/* AUD-106, AUD-027: what people are told when a call fails */
import { test } from "vitest";
import assert from "node:assert/strict";
import { ApiError, errorMessage, RequestTimeoutError } from "@/common/api/errors";

const offline = (value: boolean) =>
  Object.defineProperty(globalThis, "navigator", { value: { onLine: !value }, configurable: true });

test("a 5xx never shows the server's text, and gives a short reference", () => {
  const err = new ApiError({
    status: 500,
    code: "INTERNAL_ERROR",
    message: 'relation "invoices" does not exist',
    requestId: "9bb93dbe-bfbc-4610-90c2-36762ae6e5bc"
  });
  assert.equal(errorMessage(err), "Something went wrong. Please try again. (Reference 9bb93dbe)");
  assert.equal(
    errorMessage(new ApiError({ status: 503, code: "X", message: "pool exhausted" })),
    "Something went wrong. Please try again."
  );
});

test("a 4xx shows the API's own message", () => {
  assert.equal(
    errorMessage(new ApiError({ status: 409, code: "CONFLICT", message: "This code is already used" })),
    "This code is already used"
  );
});

test("a failed fetch says offline or unreachable", () => {
  offline(true);
  assert.equal(errorMessage(new TypeError("Failed to fetch")), "You're offline. Check your connection and try again.");
  offline(false);
  assert.equal(
    errorMessage(new TypeError("Failed to fetch")),
    "Can't reach the server. Check your connection and try again."
  );
});

test("a timeout says whether a change may have been saved", () => {
  assert.match(errorMessage(new RequestTimeoutError("GET")), /took too long/);
  const write = new RequestTimeoutError("POST");
  assert.equal(write.write, true);
  assert.match(errorMessage(write), /may or may not have been saved/);
});
