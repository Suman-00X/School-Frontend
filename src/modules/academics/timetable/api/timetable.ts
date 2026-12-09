import { useQuery } from "@tanstack/react-query";
import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { ApiBody, Schemas } from "@/common/api/contract";
import { fetchAll } from "../../shared/api/fetchAll";

/* The bell schedule of an academic year (GET /academics/periods, header's year) */
export type Period = Schemas["Period"];

/* Times as "08:30" */
export type PeriodInput = ApiBody<"/academics/periods", "post">;
export type PeriodChanges = ApiBody<"/academics/periods/{periodId}", "patch">;
/* One lesson of a weekly grid */
export type GridSlot = Schemas["TimetableGridSlot"];

export type GridDay = { weekday: number; name: string; slots: GridSlot[] };
export type GridPeriod = Schemas["TimetableGridPeriod"];

/* The weekly grid shared by the section, teacher and "my week" views (weekly off days left out) */
export type TimetableGridData = { periods: GridPeriod[]; days: GridDay[] };

export type SectionTimetable = Schemas["SectionTimetable"];
export type TeacherTimetable = Schemas["TeacherTimetable"];

/* weekday: ISO, 1 = Monday … 7 = Sunday. teacherId: default the teacher assigned to the
   subject in the section */
export type SlotInput = ApiBody<"/academics/timetable/slots", "post">;
export const PERIODS_PATH = "/academics/periods";
export const SLOTS_PATH = "/academics/timetable/slots";
export const sectionGridPath = (sectionId: string) => `/academics/timetable/sections/${segment(sectionId)}`;
export const teacherGridPath = (teacherId: string) => `/academics/timetable/teachers/${segment(teacherId)}`;
export const MY_TIMETABLE_PATH = "/me/teaching/timetable";

export const createPeriod = (body: PeriodInput) => api.post<Period>(PERIODS_PATH, body);
export const updatePeriod = ({ id, version, ...body }: PeriodChanges & { id: string; version?: string }) =>
  api.patch<Period>(`${PERIODS_PATH}/${segment(id)}`, body, { version });
export const deletePeriod = (id: string) => api.delete<Period>(`${PERIODS_PATH}/${segment(id)}`);

export const createSlot = (body: SlotInput) => api.post<unknown>(SLOTS_PATH, body);
/* PATCH: null clears the room */
export type SlotPatch = ApiBody<"/academics/timetable/slots/{slotId}", "patch">;
export const updateSlot = ({ id, version, ...body }: SlotPatch & { id: string; version?: string }) =>
  api.patch<unknown>(`${SLOTS_PATH}/${segment(id)}`, body, { version });
export const deleteSlot = (id: string) => api.delete<unknown>(`${SLOTS_PATH}/${segment(id)}`);

/* Every write here can change any grid: refresh them all */
export const TIMETABLE_INVALIDATE = ["/academics/timetable", "/academics/periods", "/me/teaching/timetable"];

/* GET /academics/section-subjects?sectionId=: the subjects taught in a section */
export type SectionSubject = Schemas["SectionSubjectRow"];

export function useSectionSubjects(sectionId: string | null | undefined) {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["/academics/section-subjects", { sectionId, all: true }],
    enabled: !!sectionId && can("academics.sectionSubjects.read"),
    staleTime: 60_000,
    queryFn: async () =>
      (await fetchAll<SectionSubject>("/academics/section-subjects", { sectionId: sectionId! })).sort((a, b) =>
        a.subject.subjectName.localeCompare(b.subject.subjectName)
      )
  });
}

/* GET /academics/teacher-assignments?sectionId=: who teaches each subject in a section (names embedded) */
export type SectionAssignment = Schemas["TeacherAssignmentRow"];

export function useSectionAssignments(sectionId: string | null | undefined) {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["/academics/teacher-assignments", { sectionId, all: true }],
    enabled: !!sectionId && can("academics.teacherAssignments.read"),
    staleTime: 60_000,
    queryFn: () => fetchAll<SectionAssignment>("/academics/teacher-assignments", { sectionId: sectionId! })
  });
}
