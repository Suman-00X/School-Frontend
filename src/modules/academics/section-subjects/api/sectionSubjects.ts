import { api, segment } from "@/common/api";
import { useApiList } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* A subject taught in one section in one year (the header's year) */
export type SectionSubject = Schemas["SectionSubjectRow"];

export type SectionSubjectInput = ApiBody<"/academics/section-subjects", "post">;
export const SECTION_SUBJECTS_PATH = "/academics/section-subjects";

export const addSectionSubject = (body: SectionSubjectInput) => api.post<SectionSubject>(SECTION_SUBJECTS_PATH, body);

export const removeSectionSubject = (id: string) =>
  api.delete<SectionSubject>(`${SECTION_SUBJECTS_PATH}/${segment(id)}`);

/* A section's subjects (a section has a handful, so one page holds them), by name */
export function useSectionSubjects(sectionId: string | null | undefined) {
  const list = useApiList<SectionSubject>(
    SECTION_SUBJECTS_PATH,
    { sectionId: sectionId ?? "", limit: 100 },
    { enabled: !!sectionId }
  );
  const rows = list.rows
    ? [...list.rows].sort((a, b) => a.subject.subjectName.localeCompare(b.subject.subjectName))
    : undefined;
  return { ...list, rows };
}
