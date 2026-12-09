import { api, segment } from "@/common/api";
import { useApiList } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* A subject a class is taught in one year (the header's year). A required one goes to every
   section of the class (a section may drop it); an optional one to the sections given it. */
export type ClassSubject = Schemas["ClassSubject"];

/* weeklyNoOfClasses: 1–50 */
type Settings = ApiBody<"/academics/class-subjects/{classSubjectId}", "patch">;

/* An existing subject (subjectId) or a new one, created with it (subject): exactly one */
type AddBody = ApiBody<"/academics/class-subjects", "post">;
export type ClassSubjectInput = Omit<AddBody, "subjectId" | "subject"> &
  ({ subjectId: string; subject?: never } | { subject: NonNullable<AddBody["subject"]>; subjectId?: never });
export const CLASS_SUBJECTS_PATH = "/academics/class-subjects";

export const addClassSubject = (body: ClassSubjectInput) => api.post<ClassSubject>(CLASS_SUBJECTS_PATH, body);

/* Made required: added to the sections that lack it; classes a week and the note follow to the sections */
export const updateClassSubject = ({ id, ...body }: Settings & { id: string }) =>
  api.patch<ClassSubject>(`${CLASS_SUBJECTS_PATH}/${segment(id)}`, body);

/* Also takes it off every section of the class */
export const removeClassSubject = (id: string) => api.delete<null>(`${CLASS_SUBJECTS_PATH}/${segment(id)}`);

/* A class's subjects (a class has a handful, so one page holds them): required first, then by name */
export function useClassSubjects(classId: string | null | undefined) {
  const list = useApiList<ClassSubject>(
    CLASS_SUBJECTS_PATH,
    { classId: classId ?? "", limit: 100 },
    { enabled: !!classId }
  );
  const rows = list.rows
    ? [...list.rows].sort(
        (a, b) =>
          Number(a.isOptional) - Number(b.isOptional) || a.subject.subjectName.localeCompare(b.subject.subjectName)
      )
    : undefined;
  return { ...list, rows };
}
