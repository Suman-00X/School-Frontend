/* Files and paths built in the browser: CSV cells that a spreadsheet would run as formulas
   (AUD-126), route params that would point an API call elsewhere (AUD-127) and PDFs opened
   in a same-origin tab (AUD-170) */
import { test } from "vitest";
import assert from "node:assert/strict";
import { csvCell, toCsv } from "@/common/utils/csv";
import { apiPath, assertSafePath, segment } from "@/common/api/paths";
import { buildUrl } from "@/common/api/client";
import { isApiError } from "@/common/api/errors";
import { isPdf, openPdf } from "@/modules/academics/certificates/api/certificates";
import { examPath } from "@/modules/academics/exams/api/exams";
import { invoicePath } from "@/modules/portal/fees/api/fees";
import { ticketPath } from "@/modules/helpdesk/queue/api/queue";

test("CSV cells that start like a formula get a leading apostrophe; plain negatives stay numbers", () => {
  assert.equal(csvCell('=HYPERLINK("http://x")'), `"'=HYPERLINK(""http://x"")"`);
  assert.equal(csvCell("+91 98765"), "'+91 98765");
  assert.equal(csvCell("@SUM(A1)"), "'@SUM(A1)");
  assert.equal(csvCell("-2+3"), "'-2+3");
  assert.equal(csvCell("\tcmd"), "'\tcmd");
  assert.equal(csvCell("\rcmd"), `"'\rcmd"`);
  assert.equal(csvCell("-500"), "-500");
  assert.equal(csvCell(-12.5), "-12.5");
  assert.equal(csvCell("Asha, Rao"), '"Asha, Rao"');
  assert.equal(csvCell(null), "");
  assert.equal(
    toCsv([
      ["row", "message"],
      [3, "=1+1 is not a name"]
    ]),
    "row,message\r\n3,'=1+1 is not a name\r\n"
  );
});

test("apiPath encodes every value as one segment", () => {
  assert.equal(apiPath`/helpdesk/tickets/${"a b/c"}/replies`, "/helpdesk/tickets/a%20b%2Fc/replies");
  assert.equal(apiPath`/library/books/${42}`, "/library/books/42");
  assert.equal(segment("..%2F"), "..%252F");
  for (const bad of ["", ".", ".."]) {
    assert.throws(
      () => segment(bad),
      (e: unknown) => isApiError(e) && e.code === "INVALID_PATH"
    );
  }
});

test("route params reach module API paths as one encoded segment (AUD-127)", () => {
  assert.equal(examPath("../../auth/sessions"), "/academics/exams/..%2F..%2Fauth%2Fsessions");
  assert.equal(invoicePath("s 1", "i/2"), "/me/students/s%201/invoices/i%2F2");
  assert.throws(
    () => ticketPath(".."),
    (e: unknown) => isApiError(e) && e.code === "INVALID_PATH"
  );
});

test("a path that would leave its endpoint is refused before it is sent", () => {
  Object.assign(globalThis, { window: { location: { origin: "http://school.test" } } });
  for (const bad of [
    "/helpdesk/tickets/../../auth/sessions",
    "/helpdesk/tickets/..",
    "/helpdesk/tickets/%2e%2E/auth",
    "/helpdesk/tickets/.%2e/auth",
    "/helpdesk/tickets/./x",
    "/helpdesk/tickets/x\\..\\auth",
    "/helpdesk/tickets/x%5c..",
    "/helpdesk/tickets/x?limit=100",
    "/helpdesk/tickets/x#y"
  ]) {
    assert.throws(() => assertSafePath(bad), isApiError, bad);
    assert.throws(() => buildUrl(bad), isApiError, bad);
  }
  for (const good of [
    "/helpdesk/tickets/9f0c5c1e-8d2b-4c4b-9c3a-2b1d4e5f6a7b",
    "/files/x.v2/download-url",
    "/a..b/c"
  ]) {
    assert.equal(assertSafePath(good), good);
  }
  assert.equal(
    buildUrl("/academics/classes", { search: "../x?y" }),
    "http://school.test/api/v1/academics/classes?search=..%2Fx%3Fy",
    "query values are encoded by the client and not checked as paths"
  );
});

test("openPdf opens only a PDF", async () => {
  assert.ok(isPdf(new Blob(["%PDF"], { type: "application/pdf" })));
  assert.ok(isPdf(new Blob(["%PDF"], { type: "Application/PDF; charset=binary" })));
  assert.ok(!isPdf(new Blob(["<script>"], { type: "text/html" })));
  assert.ok(!isPdf(new Blob(["?"])));

  let closed = 0;
  const tab = { location: { href: "" }, close: () => void closed++ };
  Object.assign(globalThis, { window: { open: () => tab, location: { href: "" } } });
  await assert.rejects(openPdf(async () => ({ blob: new Blob(["<script>alert(1)</script>"], { type: "text/html" }) })));
  assert.equal(closed, 1, "the tab is closed again");
  assert.equal(tab.location.href, "");

  await openPdf(async () => ({ blob: new Blob(["%PDF-1.4"], { type: "application/pdf" }) }));
  assert.match(tab.location.href, /^blob:/);
});
