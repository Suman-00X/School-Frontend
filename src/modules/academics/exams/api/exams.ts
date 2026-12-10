import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";
import { hhmm } from "@/common/utils/format";

/* Exams of an academic year and their papers (backend academics/exams) */

export type ExamType = "INTERNAL" | "FINAL";
export const EXAM_TYPES: ExamType[] = ["INTERNAL", "FINAL"];
export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  INTERNAL: "Internal",
  FINAL: "Final"
};

export type Exam = Schemas["Exam"];

export type ExamInput = ApiBody<"/academics/exams", "post">;

/* PATCH: null clears the type, the dates and the scale; "" clears the description */
export type ExamPatch = ApiBody<"/academics/exams/{examId}", "patch">;
export type PaperComponent = "THEORY" | "PRACTICAL" | "INTERNAL" | "PROJECT" | "ORAL";
export const PAPER_COMPONENTS: PaperComponent[] = ["THEORY", "PRACTICAL", "INTERNAL", "PROJECT", "ORAL"];
export const COMPONENT_LABELS: Record<PaperComponent, string> = {
  THEORY: "Theory",
  PRACTICAL: "Practical",
  INTERNAL: "Internal assessment",
  PROJECT: "Project",
  ORAL: "Oral"
};

/* MARKS: marked out of maxMarks. GRADE: a grade only (Art, Conduct), no marks */
export type GradingType = "MARKS" | "GRADE";

export type ExamPaper = Schemas["ExamPaperRow"];

/* The page always says how the paper is graded */
export type PaperInput = ApiBody<"/academics/exams/{examId}/papers", "post"> & { gradingType: GradingType };

/* Section, subject, grading type and component are fixed once the paper exists; null clears
   the date, the times and the room */
export type PaperPatch = ApiBody<"/academics/exams/{examId}/papers/{paperId}", "patch">;
export const EXAMS_PATH = "/academics/exams";
export const examPath = (examId: string) => `${EXAMS_PATH}/${segment(examId)}`;
export const papersPath = (examId: string) => `${EXAMS_PATH}/${segment(examId)}/papers`;

export const createExam = (body: ExamInput) => api.post<Exam>(EXAMS_PATH, body);
/* All or nothing, at most 200; names must not repeat */
export const createExams = (exams: ApiBody<"/academics/exams/bulk", "post">["exams"]) =>
  api.post<Exam[]>(`${EXAMS_PATH}/bulk`, { exams });
export const updateExam = ({ id, version, ...body }: ExamPatch & { id: string; version?: string }) =>
  api.patch<Exam>(examPath(id), body, { version });
/* Refused (409) once results are published, marks are recorded or a scheme combines the exam; its papers go with it */
export const deleteExam = (examId: string) => api.delete<null>(examPath(examId));

export const createPaper = ({ examId, ...body }: PaperInput & { examId: string }) =>
  api.post<ExamPaper>(papersPath(examId), body);
export const updatePaper = ({
  examId,
  paperId,
  version,
  ...body
}: PaperPatch & { examId: string; paperId: string; version?: string }) =>
  api.patch<ExamPaper>(`${papersPath(examId)}/${segment(paperId)}`, body, { version });
export const deletePaper = ({ examId, paperId }: { examId: string; paperId: string }) =>
  api.delete<null>(`${papersPath(examId)}/${segment(paperId)}`);

export const useExam = (examId: string | null | undefined) => useApiGet<Exam>(examId ? examPath(examId) : null);

/* Every exam of the header's year, earliest first (pickers) */
export function useAllExams(enabled = true) {
  const { can } = useAuth();
  const allowed = enabled && can("academics.exams.read");
  const q = useQuery({
    queryKey: [EXAMS_PATH, { all: true }],
    enabled: allowed,
    staleTime: 30_000,
    queryFn: async () =>
      (await fetchAll<Exam>(EXAMS_PATH)).sort(
        (a, b) =>
          String(a.startDate ?? "9999").localeCompare(String(b.startDate ?? "9999")) ||
          a.examName.localeCompare(b.examName)
      )
  });
  return { ...q, exams: q.data ?? [] };
}

/* Every paper of an exam the person may see (a teacher: their sections only), optionally one section */
export function useExamPapers(examId: string | null | undefined, sectionId?: string) {
  return useQuery({
    queryKey: [examId ? papersPath(examId) : "exam-papers", { all: true, sectionId: sectionId ?? "" }],
    enabled: !!examId,
    queryFn: () =>
      fetchAll<ExamPaper>(papersPath(examId!), {
        sectionId: sectionId || undefined
      })
  });
}

/* A subject's parts in the order they are read: Theory, Practical, then the others; a whole paper first */
export const componentRank = (c: PaperComponent | null | undefined) => (c ? PAPER_COMPONENTS.indexOf(c) + 1 : 0);

/* Papers by date (U28) with each subject's parts together, Theory before Practical: subjects by
   their first paper's date and time, then by the part */
export function inPaperOrder<
  P extends {
    subjectId: string;
    component: PaperComponent | null;
    displayCode: string;
    examDate: string | null;
    startTime: string | null;
  }
>(papers: P[]): P[] {
  const when = (p: P) => `${p.examDate ?? "9999-99-99"} ${p.startTime ?? "99"}`;
  const first = new Map<string, string>();
  for (const p of papers) {
    const at = when(p);
    if (!first.has(p.subjectId) || at < first.get(p.subjectId)!) first.set(p.subjectId, at);
  }
  return [...papers].sort(
    (a, b) =>
      first.get(a.subjectId)!.localeCompare(first.get(b.subjectId)!) ||
      a.subjectId.localeCompare(b.subjectId) ||
      componentRank(a.component) - componentRank(b.component) ||
      a.displayCode.localeCompare(b.displayCode)
  );
}

/* "Theory", or "" for a whole paper */
export const componentLabel = (c: PaperComponent | null | undefined) => (c ? COMPONENT_LABELS[c] : "");

export const timeRange = (p: Pick<ExamPaper, "startTime" | "endTime">) =>
  p.startTime ? `${hhmm(p.startTime)}${p.endTime ? `–${hhmm(p.endTime)}` : ""}` : "";

/* "English · Theory" */
export const paperTitle = (p: Pick<ExamPaper, "subject" | "component">) =>
  p.component ? `${p.subject.subjectName} · ${componentLabel(p.component)}` : p.subject.subjectName;

export const marksLabel = (p: Pick<ExamPaper, "gradingType" | "maxMarks" | "passMarks">) =>
  p.gradingType === "GRADE"
    ? "Graded"
    : `${p.maxMarks ?? "—"}${p.passMarks !== null && p.passMarks !== undefined ? ` (pass ${p.passMarks})` : ""}`;
