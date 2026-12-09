import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiList } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* A class's division in one academic year (the header's year), as lists and the detail show it */
export type Section = Schemas["SectionDetail"];

/* The API gives only the employee code; names come from GET /users/teachers when permitted */
export type TeacherRef = Section["classTeacher"];

/* A created or updated section (without its class and teachers) */
export type SavedSection = Schemas["Section"];

/* sectionName: 1–5 letters or digits, upper-cased by the API; deputyClassTeacherId null removes the deputy */
export type SectionInput = ApiBody<"/academics/sections", "post">;
export type SectionChanges = ApiBody<"/academics/sections/{sectionId}", "patch">;

export const SECTIONS_PATH = "/academics/sections";

export const createSection = (body: SectionInput) => api.post<SavedSection>(SECTIONS_PATH, body);

/* All or nothing, at most 200 */
export const createSections = (sections: SectionInput[]) =>
  api.post<SavedSection[]>(`${SECTIONS_PATH}/bulk`, { sections });

/* Only a section nothing uses yet (409 names what does); its subjects go with it */
export const deleteSection = (id: string) => api.delete<null>(`${SECTIONS_PATH}/${segment(id)}`);
export const updateSection = ({ id, version, ...body }: SectionChanges & { id: string; version?: string }) =>
  api.patch<SavedSection>(`${SECTIONS_PATH}/${segment(id)}`, body, { version });

/* GET /users/teachers rows, as much as the pickers need */
export type TeacherOption = {
  id: string;
  employeeCode: string;
  user: { firstName: string; lastName: string; email: string };
};

/* Teachers for the class-teacher pickers (ADMIN, PRINCIPAL, STAFF can list them) */
export function useTeacherOptions() {
  const { can } = useAuth();
  const enabled = can("users.teachers.read");
  const list = useApiList<TeacherOption>("/users/teachers", { limit: 100 }, { enabled });
  const byId = new Map((list.rows ?? []).map(t => [t.id, t]));
  const label = (ref: TeacherRef) => {
    if (!ref) return null;
    const t = byId.get(ref.id);
    return t ? `${t.user.firstName} ${t.user.lastName} (${t.employeeCode})` : ref.employeeCode;
  };
  const options = (list.rows ?? []).map(t => ({
    value: t.id,
    label: `${t.user.firstName} ${t.user.lastName}`,
    description: t.employeeCode
  }));
  return { enabled, options, label, isLoading: list.isLoading };
}
