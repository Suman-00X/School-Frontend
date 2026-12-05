/* AUD-045: the certificate / report card preview frame loads nothing and runs nothing */
import { test } from "vitest";
import assert from "node:assert/strict";
import { DOCUMENT_CSP, PREVIEW_SANDBOX, withDocumentCsp } from "@/modules/academics/certificates/utils/previewFrame";

test("the frame never runs scripts", () => {
  assert.ok(!PREVIEW_SANDBOX.split(/\s+/).includes("allow-scripts"));
  assert.ok(!PREVIEW_SANDBOX.includes("allow-top-navigation"));
});

test("the policy allows no network: inline styles and data: images and fonts only", () => {
  assert.match(DOCUMENT_CSP, /default-src 'none'/);
  assert.match(DOCUMENT_CSP, /img-src data:;/);
  assert.doesNotMatch(DOCUMENT_CSP, /https?:|\*|'self'/);
});

test("the policy comes first in the head, before any style or image", () => {
  const doc =
    '<!doctype html><html><head><meta charset="utf-8"><style>@import url(http://x/a.css)</style></head><body><img src="http://x/b.png"></body></html>';
  const framed = withDocumentCsp(doc);
  assert.ok(framed.startsWith('<!doctype html><html><head><meta http-equiv="Content-Security-Policy"'));
  assert.ok(framed.indexOf("Content-Security-Policy") < framed.indexOf("<style>"));
  assert.equal(withDocumentCsp(framed), framed, "added once");
  assert.ok(withDocumentCsp("<p>x</p>").startsWith("<head><meta http-equiv"));
  assert.ok(withDocumentCsp("<!DOCTYPE html><p>x</p>").startsWith("<!DOCTYPE html><head><meta"));
});
