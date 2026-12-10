/* N6: the marks grid lists papers by date, each subject's parts together, Theory before Practical */
import { test } from "vitest";
import assert from "node:assert/strict";
import { inPaperOrder, type PaperComponent } from "@/modules/academics/exams/api/exams";

const paper = (displayCode: string, subjectId: string, component: PaperComponent | null, examDate: string | null) => ({
  displayCode,
  subjectId,
  component,
  examDate,
  startTime: null
});

test("orders subjects by their first paper's date, a subject's Theory before its Practical", () => {
  const papers = [
    paper("CSC", "cs", null, "2026-12-16"),
    paper("ENG", "en", null, "2026-12-18"),
    /* the practical sits a day before the theory, and its code sorts first */
    paper("SCI-PR", "sci", "PRACTICAL", "2026-12-13"),
    paper("SCI-TH", "sci", "THEORY", "2026-12-14")
  ];
  assert.deepEqual(
    inPaperOrder(papers).map(p => p.displayCode),
    ["SCI-TH", "SCI-PR", "CSC", "ENG"]
  );
});

test("puts papers without a date last, by code", () => {
  const papers = [paper("B", "b", null, null), paper("A", "a", null, null), paper("C", "c", null, "2026-12-01")];
  assert.deepEqual(
    inPaperOrder(papers).map(p => p.displayCode),
    ["C", "A", "B"]
  );
});
