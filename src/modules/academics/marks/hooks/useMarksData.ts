import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAll } from "@/common/api";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import { sectionTitle } from "../../shared/utils/sectionTitle";
import { useAllExams, useExamPapers } from "../../exams/api/exams";
import { gradesOf, useGradeScales, usePolicyResolution } from "../../exams/api/grading";
import { fetchSectionMarks, MARKS_PATH, useTeachingSections } from "../api/marks";
import { cellFromRecord, cellKey, type Cell } from "../utils/cells";
import type { GridStudent } from "../components/MarksGrid";

type Enrollment = {
  id: string;
  studentId: string;
  rollNumber: string | null;
  status: "ACTIVE" | "LEFT";
  student: {
    id: string;
    studentCode: string;
    admissionNumber: string | null;
    user: { firstName: string; lastName: string };
  };
};

/* What the marks grid shows for the picked exam, section and paper: the papers this person may
   mark, the section's roster, the marks already saved and the grades a graded paper takes */
export function useMarksData(examId: string, sectionId: string, requestedPaperId: string | null) {
  const { exams, isLoading: examsLoading } = useAllExams();
  const exam = exams.find(e => e.id === examId);
  const papers = useExamPapers(examId || null);
  const teaching = useTeachingSections();
  const { byId: sectionsById } = useSectionOptions();
  const scales = useGradeScales();

  /* What this person may mark: a teacher only their subjects (class teacher: every subject) */
  const markable = useMemo(
    () => (papers.data ?? []).filter(p => teaching.canMark(p.sectionId, p.subjectId)),
    [papers.data, teaching]
  );
  const sectionChoices = useMemo(() => {
    const ids = [...new Set(markable.map(p => p.sectionId))];
    return ids
      .map(id => {
        const s = sectionsById.get(id);
        const fallback = markable.find(p => p.sectionId === id)!.section.sectionName;
        return {
          id,
          label: s ? sectionTitle(s) : `Section ${fallback}`,
          order: s ? (s.class?.classOrder ?? 0) * 100 + s.sectionName.charCodeAt(0) : 1e9
        };
      })
      .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
  }, [markable, sectionsById]);
  const sectionPapers = useMemo(
    () => markable.filter(p => p.sectionId === sectionId).sort((a, b) => a.displayCode.localeCompare(b.displayCode)),
    [markable, sectionId]
  );
  const paperId =
    requestedPaperId && sectionPapers.some(p => p.id === requestedPaperId)
      ? requestedPaperId
      : (sectionPapers[0]?.id ?? "");
  const paper = sectionPapers.find(p => p.id === paperId);

  /* Roster: every enrollment of the section (left students shown, not editable) */
  const roster = useQuery({
    queryKey: ["/academics/enrollments", { sectionId, all: true }],
    enabled: !!sectionId,
    queryFn: () => fetchAll<Enrollment>("/academics/enrollments", { sectionId })
  });
  const students: GridStudent[] = useMemo(
    () =>
      [...(roster.data ?? [])]
        .sort(
          (a, b) =>
            (a.status === b.status ? 0 : a.status === "LEFT" ? 1 : -1) ||
            String(a.rollNumber ?? "~").localeCompare(String(b.rollNumber ?? "~"), undefined, { numeric: true })
        )
        .map(e => ({
          studentId: e.studentId,
          rollNumber: e.rollNumber,
          name: `${e.student.user.firstName} ${e.student.user.lastName}`,
          sub: e.status === "LEFT" ? "Left the section" : (e.student.admissionNumber ?? e.student.studentCode),
          left: e.status === "LEFT"
        })),
    [roster.data]
  );

  /* Marks already saved in the section for the exam (with each entry's id, to clear it, and
     version, so a save over marks someone else saved meanwhile is refused). Fetched once per
     exam and section; the papers only shape the cells, so papers arriving later (or this
     person's teaching sections) do not fetch them again (AUD-155). */
  const records = useQuery({
    queryKey: [MARKS_PATH, "grid", { examId, sectionId }],
    enabled: !!examId && !!sectionId && students.length > 0,
    queryFn: () => fetchSectionMarks(sectionId, examId)
  });
  const savedData = useMemo(() => {
    if (!records.data) return undefined;
    const byId = new Map(sectionPapers.map(p => [p.id, p]));
    const cells: Record<string, Cell> = {};
    const ids: Record<string, string> = {};
    const versions: Record<string, string> = {};
    for (const m of records.data) {
      const p = byId.get(m.examPaperId);
      if (!p) continue;
      cells[cellKey(m.studentId, m.examPaperId)] = cellFromRecord(m, p);
      ids[cellKey(m.studentId, m.examPaperId)] = m.id;
      versions[cellKey(m.studentId, m.examPaperId)] = m.updatedAt;
    }
    return { cells, ids, versions };
  }, [records.data, sectionPapers]);
  const saved = {
    data: savedData,
    error: records.error,
    isLoading: records.isLoading,
    refetch: records.refetch
  };
  const originals = useMemo(() => savedData?.cells ?? {}, [savedData]);

  /* Which grades a graded paper takes: the policy's co-scholastic scale, else the exam's or policy's scale */
  const hasGraded = sectionPapers.some(p => p.gradingType === "GRADE");
  const resolution = usePolicyResolution(hasGraded ? examId : undefined, hasGraded ? sectionId : undefined);
  const gradeList = useMemo(() => {
    const policy = resolution.data?.policy;
    const id = policy?.coScholasticScaleId ?? exam?.gradeScaleId ?? policy?.gradeScaleId;
    const scale = (id ? scales.byId.get(id) : null) ?? scales.defaultScale;
    return scale ? gradesOf(scale).map(b => b.grade) : null;
  }, [resolution.data, exam?.gradeScaleId, scales.byId, scales.defaultScale]);

  const paperById = useMemo(() => new Map(sectionPapers.map(p => [p.id, p])), [sectionPapers]);

  return {
    exams,
    examsLoading,
    exam,
    papers,
    teaching,
    sectionChoices,
    sectionPapers,
    paperId,
    paper,
    roster,
    students,
    saved,
    originals,
    gradeList,
    paperById
  };
}

export type MarksData = ReturnType<typeof useMarksData>;
