import { useQuery } from "@tanstack/react-query";
import { api } from "@/common/api";
import { useApiList } from "@/common/hooks";
import type { Schemas } from "@/common/api/contract";
import { sectionTitle } from "@/modules/academics";

/* The academics reads that admission and the section roster need */

/* Types generated from the API's OpenAPI document (npm run api:types) */
export type SchoolClass = Schemas["SchoolClass"];

/* As lists show it: with its class and the class teacher's employee code (no name) */
export type Section = Schemas["SectionDetail"];

/* A section roster row (GET /academics/enrollments) */
export type Enrollment = Schemas["EnrollmentRow"];

/* The same list read as the Classes page and the grading screens (one cache entry, { rows, meta }),
   in class order */
export function useClasses(enabled = true) {
  const list = useApiList<SchoolClass>("/academics/classes", { limit: 100 }, { enabled });
  const rows = list.rows ? [...list.rows].sort((a, b) => a.classOrder - b.classOrder) : undefined;
  return { ...list, rows };
}

/* Sections of one year (sent as X-Academic-Year-Id), optionally of one class.
   undefined year = the header's year. */
export const useSections = (classId: string | null, academicYearId?: string, enabled = true) =>
  useQuery({
    queryKey: ["/academics/sections", { classId, academicYearId: academicYearId ?? "header" }],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await api.get<Section[]>(
        "/academics/sections",
        { classId, limit: 100 },
        academicYearId ? { academicYearId } : {}
      );
      return { rows: res.data, total: res.meta?.total ?? res.data.length };
    }
  });

/* Section roster for the header's year */
export const useRoster = (sectionId: string, page: number) =>
  useApiList<Enrollment>("/academics/enrollments", { sectionId, page, limit: 50 }, { enabled: !!sectionId });

/* "Class 8-B" (sectionTitle), with the class looked up when the section came without it */
export const sectionLabel = (s: Section, classes?: SchoolClass[]) =>
  sectionTitle({ ...s, class: s.class ?? classes?.find(c => c.id === s.classId) ?? null });
