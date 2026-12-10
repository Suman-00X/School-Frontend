/* N5: a teacher assessment checks marks as they are typed, like the exam marks grid */
import { test } from "vitest";
import assert from "node:assert/strict";
import { marksProblem } from "@/modules/academics/assessments/api/assessments";

test("says at once when marks are over the maximum or below 0", () => {
  assert.equal(marksProblem("12", 10), "Out of 10: 12 is too high");
  assert.equal(marksProblem("-1", 10), "Marks can't be negative");
});

test("accepts marks from 0 to the maximum, and an empty cell", () => {
  for (const marks of ["0", "7.5", "10", "", " "]) assert.equal(marksProblem(marks, 10), null);
});
