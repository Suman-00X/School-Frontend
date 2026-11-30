/* AUD-105: field messages name their field */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldErrorText, fieldMessageId } from "@/common/ui/fieldText";

test("predicate messages get the label in front", () => {
  assert.equal(fieldErrorText("is required", "First name"), "First name is required");
  assert.equal(fieldErrorText("must be a valid email", "Email"), "Email must be a valid email");
  assert.equal(fieldErrorText("is required", undefined), "This field is required");
});

test("other messages are kept, with a capital letter", () => {
  assert.equal(fieldErrorText("Enter a name, e.g. Tuition", "Name"), "Enter a name, e.g. Tuition");
  assert.equal(fieldErrorText("pick a section", "Section"), "Pick a section");
});

test("the message line has a stable id the control points at", () => {
  assert.equal(fieldMessageId("r1"), "r1-msg");
});
