/* AC-15 class sheet: a card with marks pending shows no overall figure (U18), grace marks read
   "25 (+2)" as on the PDF (U25), students without an admit card are flagged (U26), and subject
   headers carry the full subject name (A6) */
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ClassSheet } from "@/modules/academics/report-cards/components/ClassSheet";
import { http, ok, server, url } from "../setup/server";
import { person, renderScreen } from "../setup/render";

const ENG = { id: "sub-eng", subjectName: "English", subjectCode: "ENG" };
const HIN = { id: "sub-hin", subjectName: "Hindi", subjectCode: "HIN" };
const line = (subject: typeof ENG, marks: number | null, grace = 0) => ({
  subject,
  category: "SCHOLASTIC",
  maxMarks: 80,
  passMarks: 27,
  marksObtained: marks,
  graceMarks: grace,
  marksAwarded: marks === null ? null : marks + grace,
  percentage: marks === null ? null : ((marks + grace) / 80) * 100,
  grade: marks === null ? null : "B1",
  remark: null,
  status: marks === null ? "NOT_RECORDED" : "PRESENT",
  passed: marks === null ? null : true,
  counted: true
});
const student = (studentId: string, firstName: string, subjects: ReturnType<typeof line>[], extra = {}) => ({
  studentId,
  rollNumber: studentId.slice(1),
  firstName,
  lastName: "Iyer",
  admissionNumber: null,
  studentCode: null,
  enrollmentStatus: "ACTIVE",
  subjects,
  coScholastic: [],
  totalObtained: 120,
  totalMax: 160,
  graceTotal: 0,
  percentage: 75,
  grade: "B1",
  gpa: null,
  result: "PASS",
  failedSubjects: [],
  compartmentSubjects: [],
  rank: 1,
  classRank: null,
  ...extra
});
const SHEET = {
  exam: { id: "e1", examName: "Half-yearly", examType: null, startDate: null, endDate: null, resultsPublishedAt: null },
  section: { id: "sec-8b", name: "Class 8-B", classId: "c8" },
  policy: { id: "p1", name: "Board", source: "SCHOOL_DEFAULT", assignmentId: null },
  gradeScale: null,
  display: {
    marks: true,
    percentage: true,
    grades: true,
    gradePoints: false,
    rank: true,
    rankToStudents: false,
    sectionRank: true,
    classRank: false
  },
  students: [
    student("s1", "Tara", [line(ENG, 25, 2), line(HIN, 70)]),
    student("s2", "Arjun", [line(ENG, 60), line(HIN, null)], {
      result: "INCOMPLETE",
      percentage: 70.52,
      grade: "B2",
      rank: null
    })
  ],
  classSize: null,
  statistics: {
    students: 2,
    appeared: 2,
    passed: 1,
    compartment: 0,
    failed: 0,
    incomplete: 1,
    passPercentage: 100,
    averagePercentage: 75,
    highestPercentage: 75,
    averageGpa: null,
    subjects: []
  }
};

describe("class sheet", () => {
  it("hides an incomplete card's overall figures and flags a student without an admit card", async () => {
    server.use(
      http.get(url("/academics/report-cards/sections/sec-8b"), () => ok(SHEET)),
      http.get(url("/academics/exams/e1/admit-cards/holders"), () =>
        ok({ cardsIssued: true, students: [{ studentId: "s1", status: "ISSUED", withdrawnReason: null }] })
      )
    );
    renderScreen(
      <ClassSheet
        source={{ kind: "exam", id: "e1", name: "Half-yearly", publishedAt: null }}
        sectionId="sec-8b"
        onOpenStudent={() => {}}
      />,
      { as: person("ADMIN"), permissions: ["academics.reportCards.read", "academics.admitCards.holders"] }
    );
    const tara = await screen.findByRole("row", { name: /Tara Iyer/ });
    expect(within(tara).getByText("25 (+2)")).toBeInTheDocument();
    expect(within(tara).getByText("75%")).toBeInTheDocument();

    const arjun = screen.getByRole("row", { name: /Arjun Iyer/ });
    expect(within(arjun).queryByText(/70\.52/)).not.toBeInTheDocument();
    expect(within(arjun).queryByText("B2")).not.toBeInTheDocument();
    expect(within(arjun).getAllByText("(marks still to enter)").length).toBeGreaterThan(0);
    expect(await within(arjun).findByText("No admit card")).toBeInTheDocument();
    expect(within(tara).queryByText("No admit card")).not.toBeInTheDocument();

    expect(screen.getByRole("columnheader", { name: /English, out of 80/ })).toBeInTheDocument();
  });
});
