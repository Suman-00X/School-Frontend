import { api } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";
import type { DiaryEntry, DiaryHomework, DiarySignature } from "@/modules/academics";
import { studentPath } from "../../shared/api/students";

/* GET /me/students/:studentId/diary/day?date= and …/days?from=&to= (the year picked in the
   portal, sent as X-Academic-Year-Id), and the parent's signature (PUT …/diary/signature, the
   current year only) */
export type FamilyDiaryDay = {
  date: string;
  sectionId: string;
  entries: DiaryEntry[];
  homework: DiaryHomework[];
  signature: DiarySignature | null;
  /* Signed before a line was added or changed */
  changedSinceSigned: boolean;
};

export type FamilyDiarySummary = {
  date: string;
  entries: number;
  signedAt: string | null;
  changedSinceSigned: boolean;
};

export const diaryPath = (studentId: string) => `${studentPath(studentId)}/diary`;

export const useFamilyDiaryDay = (studentId: string, date: string, academicYearId?: string) =>
  useApiGet<FamilyDiaryDay>(`${diaryPath(studentId)}/day`, { date }, { academicYearId });
export const useFamilyDiaryDays = (studentId: string, from: string, to: string, academicYearId?: string) =>
  useApiGet<FamilyDiarySummary[]>(`${diaryPath(studentId)}/days`, { from, to }, { academicYearId });

export const signDiary = ({
  studentId,
  date,
  note
}: ApiBody<"/me/students/{studentId}/diary/signature", "put"> & { studentId: string }) =>
  api.put<DiarySignature>(`${diaryPath(studentId)}/signature`, note ? { date, note } : { date });
