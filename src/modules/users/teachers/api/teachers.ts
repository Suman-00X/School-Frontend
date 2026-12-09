import { api, segment } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* A teacher with the account summary (`user`) */
export type Teacher = Schemas["Teacher"];
/* What an edit answers: the profile without `user` (callers refetch) */
export type TeacherProfile = Schemas["TeacherProfile"];

export type NewTeacherBody = ApiBody<"/users/teachers", "post">;
export type TeacherProfileBody = ApiBody<"/users/teachers/{teacherId}", "patch">;

export const useTeacher = (teacherId: string | undefined) =>
  useApiGet<Teacher>(teacherId ? `/users/teachers/${segment(teacherId)}` : null);

/* employeeCode is generated */
export const createTeacher = (body: NewTeacherBody) => api.post<Teacher>("/users/teachers", body);

export const updateTeacher = (teacherId: string, body: TeacherProfileBody, version?: string) =>
  api.patch<TeacherProfile>(`/users/teachers/${segment(teacherId)}`, body, { version });

/* ---- teaching (academics module, year-scoped by the header's year) ---- */

export type TeacherAssignment = {
  id: string;
  sectionId: string;
  subjectId: string;
  description: string | null;
  section: { id: string; sectionName: string };
  subject: { id: string; subjectName: string; subjectCode: string };
};

/* Only for labelling sections with their class and spotting class-teacher duties */
export type SectionRef = {
  id: string;
  sectionName: string;
  classTeacherId: string | null;
  deputyClassTeacherId: string | null;
  class?: { id: string; className: string } | null;
};

export type TimetableSlot = {
  id: string;
  period: { id: string; periodNumber: number; name: string; startTime: string; endTime: string };
  subject: { id: string; subjectName: string; subjectCode: string } | null;
  section: { id: string; name: string } | null;
  room: string | null;
};

export type TeacherTimetable = {
  teacherId: string;
  weeklyLessons: number;
  periods: { id: string; periodNumber: number; name: string; startTime: string; endTime: string; isBreak: boolean }[];
  days: { weekday: number; name: string; slots: TimetableSlot[] }[];
};
