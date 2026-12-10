import { useQuery } from "@tanstack/react-query";
import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* Teachers' own marked work counted in assessment-scheme buckets (backend academics/assessments).
   Per subject, a student's counted items are averaged (each item's percentage counts equally)
   and the average carries the bucket's weight in the scheme. */

export type AssessmentType = "TEST" | "ASSIGNMENT" | "PROJECT" | "HOMEWORK" | "OTHER";
/* Homework items are made from the homework itself (its "Counts toward" bucket) */
export const ITEM_TYPES: AssessmentType[] = ["TEST", "ASSIGNMENT", "PROJECT", "OTHER"];
export const TYPE_LABELS: Record<AssessmentType, string> = {
  TEST: "Test",
  ASSIGNMENT: "Assignment",
  PROJECT: "Project",
  HOMEWORK: "Homework",
  OTHER: "Other"
};

/* ABSENT counts 0%; EXEMPT and MEDICAL leave the item out for the student */
export type EntryStatus = "MARKED" | "ABSENT" | "EXEMPT" | "MEDICAL";
/* What is wrong with typed marks out of max, as the exam marks grid says it; null: fine or empty */
export const marksProblem = (marks: string, max: number): string | null => {
  const value = marks.trim();
  if (!value) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return "Marks are a number";
  if (n < 0) return "Marks can't be negative";
  if (n > max) return `Out of ${max}: ${value} is too high`;
  return null;
};

export const STATUS_LABELS: Record<EntryStatus, string> = {
  MARKED: "Marked",
  ABSENT: "Absent (0)",
  EXEMPT: "Exempt",
  MEDICAL: "Medical"
};

export type Bucket = Schemas["AssessmentBucket"];

export type Assessment = Schemas["AssessmentItem"] &
  Partial<Pick<Schemas["AssessmentRow"], "section" | "subject" | "entries">>;

export type AssessmentInput = ApiBody<"/academics/assessments", "post">;

export type AssessmentPatch = ApiBody<"/academics/assessments/{assessmentId}", "patch">;
/* GET /academics/assessments/:id/marks: every student of the section */
export type ItemMarks = Schemas["AssessmentMarks"];

/* version: the entry's version as loaded (null: none); 409 VERSION_CONFLICT when someone saved it since */
export type MarksEntry = ApiBody<"/academics/assessments/{assessmentId}/marks", "post">["marks"][number];

export const ASSESSMENTS_PATH = "/academics/assessments";
export const assessmentPath = (id: string) => `${ASSESSMENTS_PATH}/${segment(id)}`;

export const createAssessment = (body: AssessmentInput) => api.post<Assessment>(ASSESSMENTS_PATH, body);
export const updateAssessment = ({ id, version, ...body }: AssessmentPatch & { id: string; version?: string }) =>
  api.patch<Assessment>(assessmentPath(id), body, { version });
export const deleteAssessment = (id: string) => api.delete<null>(assessmentPath(id));
/* At most 500 entries -> { created, updated, cleared } */
export const recordItemMarks = ({ id, marks }: { id: string; marks: MarksEntry[] }) =>
  api.post<{ created: number; updated: number; cleared: number }>(`${assessmentPath(id)}/marks`, { marks });

export const useAssessment = (id: string | null | undefined) => useApiGet<Assessment>(id ? assessmentPath(id) : null);
export const useItemMarks = (id: string | null | undefined) =>
  useApiGet<ItemMarks>(id ? `${assessmentPath(id)}/marks` : null);

/* The header year's buckets teachers can fill */
export function useBuckets(enabled = true) {
  const { can } = useAuth();
  const q = useQuery({
    queryKey: [`${ASSESSMENTS_PATH}/buckets`],
    enabled: enabled && can("academics.assessments.read"),
    staleTime: 30_000,
    queryFn: async () => (await api.get<Bucket[]>(`${ASSESSMENTS_PATH}/buckets`)).data
  });
  const buckets = q.data ?? [];
  return {
    ...q,
    buckets,
    byId: new Map(buckets.map(b => [b.id, b])),
    /* "Teacher assessments · 20% of Annual" */
    options: buckets.map(b => ({
      value: b.id,
      label: `${b.name} · ${b.weight}% of ${b.scheme.name}`,
      disabled: b.locked,
      description: b.locked ? "Results published" : undefined
    }))
  };
}

/* "75 of 100" / "Graded by homework" */
export const percentLabel = (p: number | null | undefined) =>
  p === null || p === undefined ? "—" : `${Math.round(p * 100) / 100}%`;
