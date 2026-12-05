/* AUD-054: someone else saved the record first (409 VERSION_CONFLICT) */
import { test } from "vitest";
import assert from "node:assert/strict";
import { ApiError, errorMessage, isVersionConflict, MESSAGES } from "@/common/api/errors";

const stale = (message: string) =>
  new ApiError({
    status: 409,
    code: "VERSION_CONFLICT",
    message,
    details: [{ field: "version", message: "is not the record's current version", current: { id: "x" } }]
  });

test("a form's conflict says the edits are kept and how to go on", () => {
  const err = stale(
    "Someone else changed this record after you opened it, so your changes were not saved. Reload it to see the current version, then make your changes again."
  );
  assert.equal(isVersionConflict(err), true);
  assert.equal(errorMessage(err), MESSAGES.versionConflict);
  assert.match(errorMessage(err), /Your edits are still here/);
});

test("a register's or grid's own wording is kept, and other 409s are not conflicts", () => {
  const register = stale("Asha Rao saved this register after you opened it, so your marks were not saved.");
  assert.equal(errorMessage(register), register.message);
  const duplicate = new ApiError({ status: 409, code: "CONFLICT", message: "This email is already used" });
  assert.equal(isVersionConflict(duplicate), false);
  assert.equal(errorMessage(duplicate), "This email is already used");
});
