/* AUD-024: marks entry (AC-14): a subject teacher marks their paper, the grid checks the
   marks before saving, and the server's refusals land on the rows */
import { screen, within } from "@testing-library/react";
import { delay } from "msw";
import { describe, expect, it } from "vitest";
import MarksEntryPage from "@/modules/academics/marks/pages/MarksEntryPage";
import { fail, http, list, server, url, ok } from "../setup/server";
import { person, renderScreen } from "../setup/render";

const EXAM = {
  id: "e1",
  academicYearId: "year-2026",
  examName: "Half-yearly",
  examType: null,
  startDate: "2026-11-20",
  endDate: "2026-11-30",
  gradeScaleId: null,
  resultsPublishedAt: null,
  description: null,
  createdAt: "2026-10-01T00:00:00Z",
  updatedAt: "2026-10-01T00:00:00Z"
};
const paper = (id: string, subjectId: string, subjectName: string, subjectCode: string) => ({
  id,
  academicYearId: "year-2026",
  examId: "e1",
  sectionId: "sec-8b",
  subjectId,
  component: null,
  gradingType: "MARKS",
  displayCode: subjectCode,
  examDate: "2026-11-21",
  startTime: null,
  endTime: null,
  room: null,
  maxMarks: 50,
  passMarks: 17,
  description: null,
  section: { id: "sec-8b", sectionName: "B" },
  subject: { id: subjectId, subjectName, subjectCode },
  updatedAt: "2026-10-01T00:00:00Z"
});
const PAPERS = [paper("p-math", "sub-math", "Mathematics", "MATH"), paper("p-eng", "sub-eng", "English", "ENG")];
const enrollment = (studentId: string, rollNumber: string, firstName: string, lastName: string) => ({
  id: `en-${studentId}`,
  studentId,
  sectionId: "sec-8b",
  rollNumber,
  status: "ACTIVE",
  student: {
    id: studentId,
    studentCode: `STU-${studentId}`,
    admissionNumber: `ADM-${studentId}`,
    user: { firstName, lastName }
  }
});
const ROSTER = [enrollment("s1", "1", "Tara", "Iyer"), enrollment("s2", "2", "Arjun", "Rao")];
/* Tara's Mathematics marks were saved earlier */
const SAVED = [
  {
    id: "m1",
    studentId: "s1",
    examPaperId: "p-math",
    marksObtained: 40,
    grade: null,
    gradeIsManual: false,
    isAbsent: false,
    absenceReason: null,
    remarks: null,
    evaluatedAt: null,
    updatedAt: "2026-11-25T10:00:00.000Z",
    examPaper: { id: "p-math", displayCode: "MATH" }
  }
];

function marksApi(onSave: (body: { marks: Record<string, unknown>[] }) => Response) {
  const posts: { marks: Record<string, unknown>[] }[] = [];
  server.use(
    http.get(url("/academics/exams"), () => list([EXAM])),
    http.get(url("/academics/exams/e1/papers"), () => list(PAPERS)),
    /* The teacher teaches Mathematics in 8-B, and isn't its class teacher */
    http.get(url("/me/teaching/sections"), () =>
      ok([{ sectionId: "sec-8b", isClassTeacher: false, subjectIds: ["sub-math"] }])
    ),
    http.get(url("/academics/sections"), () =>
      list([
        { id: "sec-8b", sectionName: "B", classId: "c8", class: { id: "c8", className: "Class 8", classOrder: 8 } }
      ])
    ),
    http.get(url("/academics/grade-scales"), () => list([])),
    http.get(url("/academics/enrollments"), () => list(ROSTER)),
    http.get(url("/academics/marks"), () => list(SAVED)),
    http.post(url("/academics/marks/bulk"), async ({ request }) => {
      const body = (await request.json()) as { marks: Record<string, unknown>[] };
      posts.push(body);
      return onSave(body);
    })
  );
  return posts;
}

const PERMISSIONS = [
  "portal.learning.teaching",
  "academics.exams.read",
  "academics.marks.read",
  "academics.marks.record",
  "academics.sections.read",
  "academics.gradeScales.read",
  "academics.academicYears.read"
];

async function openGrid(permissions = PERMISSIONS) {
  const view = renderScreen(<MarksEntryPage />, {
    route: "/academics/marks?examId=e1&sectionId=sec-8b",
    path: "/academics/marks",
    as: person("TEACHER"),
    permissions
  });
  const tara = await screen.findByRole("textbox", { name: "Mathematics marks for Tara Iyer, out of 50" });
  return { ...view, tara, arjun: screen.getByRole("textbox", { name: "Mathematics marks for Arjun Rao, out of 50" }) };
}

describe("marks entry", () => {
  it("shows the saved marks and only the papers the teacher teaches", async () => {
    marksApi(() => ok({ created: 0, updated: 0 }));
    const { tara, arjun } = await openGrid();
    expect(tara).toHaveValue("40");
    expect(arjun).toHaveValue("");
    expect(screen.queryByRole("textbox", { name: /English marks/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save marks/ })).toBeDisabled();
  });

  it("loads the saved marks once, even when the teacher's sections arrive after the papers (AUD-155)", async () => {
    marksApi(() => ok({ created: 0, updated: 0 }));
    let markReads = 0;
    server.use(
      http.get(url("/academics/marks"), () => {
        markReads++;
        return list(SAVED);
      }),
      /* The teaching sections (which papers this teacher marks) come in last */
      http.get(url("/me/teaching/sections"), async () => {
        await delay(150);
        return ok([{ sectionId: "sec-8b", isClassTeacher: false, subjectIds: ["sub-math"] }]);
      })
    );
    const { tara } = await openGrid();
    expect(tara).toHaveValue("40");
    expect(markReads).toBe(1);
  });

  it("saves the typed marks with each saved entry's version", async () => {
    const posts = marksApi(() => ok({ created: 1, updated: 1 }, { message: "Marks saved: 1 new, 1 updated" }));
    const { user, tara, arjun } = await openGrid();
    await user.clear(tara);
    await user.type(tara, "42");
    await user.type(arjun, "45.5");
    expect(screen.getByText("2 unsaved changes")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Save marks/ }));

    expect(await screen.findByText("Marks saved: 1 new, 1 updated")).toBeInTheDocument();
    expect(posts).toEqual([
      {
        marks: [
          {
            studentId: "s1",
            examPaperId: "p-math",
            isAbsent: false,
            marksObtained: 42,
            version: "2026-11-25T10:00:00.000Z"
          },
          { studentId: "s2", examPaperId: "p-math", isAbsent: false, marksObtained: 45.5, version: null }
        ]
      }
    ]);
  });

  it("refuses marks above the paper's maximum without sending anything", async () => {
    const posts = marksApi(() => ok({ created: 1, updated: 0 }));
    const { user, arjun } = await openGrid();
    await user.type(arjun, "60");
    expect(arjun).toHaveAttribute("aria-invalid", "true");
    await user.click(screen.getByRole("button", { name: /Save marks/ }));
    expect(await screen.findByText("Fix the entry marked in red first. Nothing was saved.")).toBeInTheDocument();
    expect(screen.getByText("Out of 50: 60 is too high")).toBeInTheDocument();
    expect(posts).toHaveLength(0);
  });

  it("shows the server's refusal on the student's row", async () => {
    marksApi(() =>
      fail(422, "1 mark was refused", {
        code: "VALIDATION_ERROR",
        details: [{ field: "marks.0", message: "Arjun Rao left the section on 2026-11-01" }]
      })
    );
    const { user, arjun } = await openGrid();
    await user.type(arjun, "30");
    await user.click(screen.getByRole("button", { name: /Save marks/ }));
    expect(await screen.findByText("1 entry was refused (marked in red). Nothing was saved.")).toBeInTheDocument();
    const row = screen.getByRole("row", { name: /Arjun Rao/ });
    expect(within(row).getByText("Arjun Rao left the section on 2026-11-01")).toBeInTheDocument();
    /* The typed marks stay, to fix and save again */
    expect(arjun).toHaveValue("30");
  });

  it("treats a letter as a status only when it is the whole cell, on Enter (U29)", async () => {
    marksApi(() => ok({ created: 0, updated: 0 }));
    const { user, arjun } = await openGrid();
    await user.type(arjun, "abc");
    expect(arjun).toHaveValue("abc");
    expect(arjun).toHaveAttribute("aria-invalid", "true");
    expect(arjun).toHaveAccessibleDescription("Marks are a number, or A, M or E alone for absent, medical or exempt");
    await user.clear(arjun);
    await user.type(arjun, "a{Enter}");
    expect(arjun).toHaveValue("AB");
    expect(arjun).not.toHaveAttribute("aria-invalid");
  });

  it("says a negative mark can't be negative", async () => {
    marksApi(() => ok({ created: 0, updated: 0 }));
    const { user, arjun } = await openGrid();
    await user.type(arjun, "-5");
    expect(screen.getByText("Marks can't be negative")).toBeInTheDocument();
  });

  it("flags a student without an admit card once the exam has cards (U26)", async () => {
    marksApi(() => ok({ created: 0, updated: 0 }));
    server.use(
      http.get(url("/academics/exams/e1/admit-cards/holders"), () =>
        ok({ cardsIssued: true, students: [{ studentId: "s1", status: "ISSUED", withdrawnReason: null }] })
      )
    );
    await openGrid([...PERMISSIONS, "academics.admitCards.holders"]);
    const arjun = screen.getByRole("row", { name: /Arjun Rao/ });
    expect(await within(arjun).findByText("No admit card")).toBeInTheDocument();
    expect(within(screen.getByRole("row", { name: /Tara Iyer/ })).queryByText("No admit card")).not.toBeInTheDocument();
  });
});
