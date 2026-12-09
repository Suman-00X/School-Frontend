import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, LONG_REQUEST_TIMEOUT_MS, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";
import type { Option } from "@/common/ui";
import { fullName } from "@/common/utils/format";
import { fetchAll } from "../../shared/api/fetchAll";
import { sectionTitle } from "../../shared/utils/sectionTitle";
import type { Section } from "../../classes/api/sections";
import { ENROLLMENTS_PATH } from "../../classes/api/rollNumbers";

export { ENROLLMENTS_PATH };

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* A student's place in one section for one academic year, as the section roster shows it */
export type Enrollment = Schemas["EnrollmentRow"];
/* A created or changed enrollment (without the student and section) */
export type SavedEnrollment = Schemas["Enrollment"];
export type EnrollmentStatus = Enrollment["status"];
export type AdmissionType = NonNullable<Enrollment["admissionType"]>;

/* capacityOverrideReason: placing a student in a full section (an administrator; see useCapacityOverride) */
export type EnrollInput = ApiBody<"/academics/enrollments", "post">;
export type EnrollmentChanges = ApiBody<"/academics/enrollments/{enrollmentId}", "patch">;

export const enroll = (body: EnrollInput) => api.post<SavedEnrollment>(ENROLLMENTS_PATH, body);
export const updateEnrollment = ({ id, ...body }: EnrollmentChanges & { id: string }) =>
  api.patch<SavedEnrollment>(`${ENROLLMENTS_PATH}/${segment(id)}`, body);

/* One student into a section of another year; their old enrollment is closed (LEFT). confirmEarly:
   before the old year has ended (required then), the old enrollment stays open until the new year is current */
export type PromoteInput = ApiBody<"/academics/enrollments/promotions", "post">;
export const promote = (body: PromoteInput) =>
  api.post<Schemas["Promotion"]>(`${ENROLLMENTS_PATH}/promotions`, body, { academicYearId: null });

/* A whole section: everyone PROMOTE to toSectionId unless an override says otherwise */
export type BulkPromoteInput = ApiBody<"/academics/enrollments/promotions/bulk", "post">;
export type PromotionOverride = NonNullable<BulkPromoteInput["overrides"]>[number];
export type PromotionAction = PromotionOverride["action"];
/* deferred: promoted before the year ended (the students stay until the new year is current);
   promotionBatchId: to undo it (null when nobody was moved) */
export type BulkPromotionResult = Schemas["SectionPromotion"];

/* A promotion as kept for undoing it (GET /academics/enrollments/promotions, the header's year as the source) */
export type PromotionBatch = Schemas["PromotionBatch"];
export const PROMOTIONS_PATH = `${ENROLLMENTS_PATH}/promotions`;
/* Removes the new enrollments and reopens the old ones (refused once the new year has attendance, marks or invoices) */
export const undoPromotion = (id: string) =>
  api.delete<Schemas["PromotionUndone"]>(`${PROMOTIONS_PATH}/${segment(id)}`);
export const promoteSection = (body: BulkPromoteInput) =>
  api.post<BulkPromotionResult>(`${ENROLLMENTS_PATH}/promotions/bulk`, body, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });

export const studentLabel = (e: Pick<Enrollment, "student">) => fullName(e.student.user);

export const ADMISSION_TYPES: { value: AdmissionType; label: string; description: string }[] = [
  { value: "NEW", label: "New", description: "Joined the school this year" },
  { value: "PROMOTED", label: "Promoted", description: "Moved up from last year" },
  { value: "REPEAT", label: "Repeat", description: "Repeating the class" }
];
/* null: an enrollment from before admission types were kept */
export const admissionLabel = (t: AdmissionType | null) =>
  t ? (ADMISSION_TYPES.find(a => a.value === t)?.label ?? t) : "—";

/* The whole roster of a section (a section has at most a few dozen students) */
export function useRoster(sectionId: string, academicYearId?: string | null) {
  return useQuery({
    queryKey: [ENROLLMENTS_PATH, { sectionId, all: true, academicYearId: academicYearId ?? "header" }],
    enabled: !!sectionId,
    queryFn: () =>
      fetchAll<Enrollment>(ENROLLMENTS_PATH, { sectionId }, academicYearId !== undefined ? { academicYearId } : {})
  });
}

/* Sections of another academic year (promotion targets), sent with that year's header */
export function useYearSections(yearId: string) {
  const q = useQuery({
    queryKey: ["/academics/sections", { yearId, all: true }],
    enabled: !!yearId,
    staleTime: 60_000,
    queryFn: async () =>
      (await fetchAll<Section>("/academics/sections", {}, { academicYearId: yearId })).sort(
        (a, b) => (a.class?.classOrder ?? 0) - (b.class?.classOrder ?? 0) || a.sectionName.localeCompare(b.sectionName)
      )
  });
  const sections = q.data;
  const options = useMemo<Option[]>(
    () => (sections ?? []).map(s => ({ value: s.id, label: sectionTitle(s) })),
    [sections]
  );
  const byId = useMemo(() => new Map((sections ?? []).map(s => [s.id, s])), [sections]);
  return { sections: sections ?? [], options, byId, isLoading: q.isLoading && !!yearId, error: q.error };
}
