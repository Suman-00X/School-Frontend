import { api, segment } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* What a class pays in a year (annual amounts per fee head), its plans and late-fee rule.
   classId null = every class. chargesLateFee true with no rule = the school's default rule. */
/* CLASS: annual amounts per fee head. TRANSPORT / HOSTEL (AUD-032): no items; each installment
   bills the months it covers at the student's stop (or fee slab) or room fee, under feeHeadId */
export type StructureKind = "CLASS" | "TRANSPORT" | "HOSTEL";

/* totalAmount null for TRANSPORT / HOSTEL; installmentPlans default first; inUse: invoices have
   been issued from it, so its items are frozen and it can't be removed (types generated from the
   API's OpenAPI document) */
export type FeeStructure = Schemas["FeeStructure"];
export type StructureItem = FeeStructure["items"][number];
export type OfferedPlan = FeeStructure["installmentPlans"][number];

export type StructureInput = ApiBody<"/finance/fee-structures", "post">;
/* No classId or kind on update; lateFeeRuleId null goes back to the school default */
export type StructureChanges = ApiBody<"/finance/fee-structures/{feeStructureId}", "patch">;
export const STRUCTURES_PATH = "/finance/fee-structures";

export const createStructure = (body: StructureInput) => api.post<FeeStructure>(STRUCTURES_PATH, body);
export const updateStructure = ({ id, version, ...body }: StructureChanges & { id: string; version?: string }) =>
  api.patch<FeeStructure>(`${STRUCTURES_PATH}/${segment(id)}`, body, { version });
export const removeStructure = (id: string) => api.delete<null>(`${STRUCTURES_PATH}/${segment(id)}`);

export const useStructure = (id: string | null) =>
  useApiGet<FeeStructure>(id ? `${STRUCTURES_PATH}/${segment(id)}` : null);

/* The year's TRANSPORT or HOSTEL structure, if it has one (a year has at most one of each:
   a second would bill every rider or resident twice) */
export const useUsageStructure = (kind: Exclude<StructureKind, "CLASS">, enabled: boolean) => {
  const q = useApiGet<FeeStructure[]>(enabled ? STRUCTURES_PATH : null, { kind, limit: 1 });
  return q.data?.[0] ?? null;
};

/* "School default", the rule's name, or "None" */
export const lateFeeLabel = (s: Pick<FeeStructure, "chargesLateFee" | "lateFeeRule">) =>
  !s.chargesLateFee ? "None" : (s.lateFeeRule?.name ?? "School default");
