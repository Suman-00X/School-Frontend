import { test } from "vitest";
import assert from "node:assert/strict";
import { columnRoles } from "@/common/ui/tableModel";

test("the primary column is the first that is not an action, unless one is marked", () => {
  const cols = [
    { key: "code", header: "Code" },
    { key: "name", header: "Name" },
    { key: "actions", header: "" }
  ];
  assert.equal(columnRoles(cols).primary, "code");
  assert.equal(columnRoles([cols[0], { ...cols[1], primary: true }, cols[2]]).primary, "name");
  /* A leading column of buttons (reorder arrows) marked as an action is skipped */
  assert.equal(columnRoles([{ key: "order", header: "", action: true }, ...cols]).primary, "code");
});

test("action columns: `actions`, a last column without a header, or marked", () => {
  const roles = columnRoles([
    { key: "invoice", header: "Invoice" },
    { key: "status", header: "" },
    { key: "pay", header: "" }
  ]);
  assert.deepEqual([...roles.actions], ["pay"]);
  assert.deepEqual(
    [
      ...columnRoles([
        { key: "a", header: "A" },
        { key: "actions", header: "" },
        { key: "x", header: "X" }
      ]).actions
    ],
    ["actions"]
  );
  assert.deepEqual(
    [
      ...columnRoles([
        { key: "a", header: "A" },
        { key: "renew", header: "Renew", action: true }
      ]).actions
    ],
    ["renew"]
  );
  /* A one-column table's only column is never its action */
  assert.deepEqual([...columnRoles([{ key: "only", header: "" }]).actions], []);
});

test("phone labels: the header text, or `label`; none on the title, the actions or an empty header", () => {
  const roles = columnRoles([
    { key: "name", header: "Name" },
    { key: "due", header: "Due" },
    { key: "icon", header: { element: true }, label: "Kind" },
    { key: "bar", header: "" },
    { key: "actions", header: "" }
  ]);
  assert.equal(roles.label({ key: "name", header: "Name" }), undefined);
  assert.equal(roles.label({ key: "due", header: "Due" }), "Due");
  assert.equal(roles.label({ key: "icon", header: { element: true }, label: "Kind" }), "Kind");
  assert.equal(roles.label({ key: "bar", header: "" }), undefined);
  assert.equal(roles.label({ key: "actions", header: "" }), undefined);
  assert.equal(roles.className({ key: "name", header: "Name", align: "right" }), "align-right cell-primary");
  assert.equal(roles.className({ key: "actions", header: "" }), "cell-actions");
});

test("sorting: a header click sorts by the column, a second click turns it round", async () => {
  const { nextSort, parseSort, ariaSort } = await import("@/common/ui/tableModel");
  assert.equal(nextSort("", "name"), "name:asc");
  assert.equal(nextSort("name:asc", "name"), "name:desc");
  assert.equal(nextSort("name:desc", "name"), "name:asc");
  assert.equal(nextSort("name", "name"), "name:desc");
  assert.equal(nextSort("name:desc", "dueDate", "desc"), "dueDate:desc");
  assert.deepEqual(parseSort("balance:desc"), { field: "balance", dir: "desc" });
  assert.equal(parseSort(""), null);
  assert.equal(ariaSort("name:desc", "name"), "descending");
  assert.equal(ariaSort("name:desc", "email"), "none");
  assert.equal(ariaSort(undefined, "email"), "none");
});
