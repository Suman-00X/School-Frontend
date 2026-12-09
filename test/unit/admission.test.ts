/* AUD-136: an admission names a parent or guardian, or records why there is none */
import { test } from "vitest";
import assert from "node:assert/strict";
import { ApiError } from "@/common/api/errors";
import { NO_PARENTS_MESSAGE, routeAdmissionError } from "@/modules/users/students/components/admission/state";

const ctx = {
  studentEmail: "",
  cards: [],
  knownStudentEmails: new Set<string>(),
  knownParentEmails: new Set<string>()
};

test("an admission refused for having no parent goes back to the Parents step", () => {
  for (const field of ["parents", "noGuardianReason"]) {
    const err = new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details: [{ location: "body", field, message: "must name at least one parent or guardian" }]
    });
    const routed = routeAdmissionError(err, ctx);
    assert.deepEqual([routed.step, routed.message], [1, NO_PARENTS_MESSAGE]);
  }
});
