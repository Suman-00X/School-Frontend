import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { Option } from "@/common/ui";
import type { ApiBody, Schemas } from "@/common/api/contract";
import { plural } from "@/common/utils/format";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* One due date of a plan; shares add up to 100, the last absorbs rounding */
export type Installment = Schemas["PlanInstallment"];

/* How a year's fee is spread over the year (belongs to one academic year, D-17). inUse:
   invoices have been issued under it, so its installments are locked */
export type InstallmentPlan = Schemas["InstallmentPlan"];

export type PlanInput = ApiBody<"/finance/installment-plans", "post">;
export type InstallmentInput = PlanInput["installments"][number];
export type PlanChanges = ApiBody<"/finance/installment-plans/{installmentPlanId}", "patch">;

export const PLANS_PATH = "/finance/installment-plans";
export const ASSIGNMENTS_PATH = "/finance/plan-assignments";
export const MAX_INSTALLMENTS = 24;

export const createPlan = (body: PlanInput) => api.post<InstallmentPlan>(PLANS_PATH, body);
export const updatePlan = ({ id, ...body }: PlanChanges & { id: string }) =>
  api.patch<InstallmentPlan>(`${PLANS_PATH}/${segment(id)}`, body);
export const removePlan = (id: string) => api.delete<null>(`${PLANS_PATH}/${segment(id)}`);

/* "4 installments" */
export const installmentsLabel = (n: number) => plural(n, "installment");

/* Every plan of the header's year, for pickers */
export function usePlanOptions(enabled = true) {
  const { can } = useAuth();
  const allowed = enabled && can("finance.installmentPlans.read");
  const q = useQuery({
    queryKey: [PLANS_PATH, { all: true }],
    enabled: allowed,
    staleTime: 60_000,
    queryFn: () => fetchAll<InstallmentPlan>(PLANS_PATH, {}, { maxPages: 5 })
  });
  const options = useMemo<Option[]>(
    () => (q.data ?? []).map(p => ({ value: p.id, label: p.name, description: installmentsLabel(p.installmentCount) })),
    [q.data]
  );
  const byId = useMemo(() => new Map((q.data ?? []).map(p => [p.id, p])), [q.data]);
  return { allowed, plans: q.data ?? [], options, byId, isLoading: q.isLoading };
}

/* ---- plan assignments (which plan each student pays by this year) ---- */

export type PlanAssignment = Schemas["PlanAssignment"];

/* One student's change, or a section / class / list's (students, scope). invoicesCancelled:
   invoice numbers cancelled and reissued under the new plan */
export type AssignResult = Schemas["PlanAssigned"] | Schemas["PlansAssigned"];

/* installmentPlanId null: back to each fee structure's default plan */
export const assignPlan = (body: ApiBody<"/finance/plan-assignments", "post">) =>
  api.post<Schemas["PlanAssigned"]>(ASSIGNMENTS_PATH, body);

/* Exactly one scope (the API checks it; the type says it too) */
export type BulkScope = { sectionId: string } | { classId: string } | { studentIds: string[] };
type BulkAssignInput = ApiBody<"/finance/plan-assignments/bulk", "post"> & BulkScope;
export const assignPlanBulk = (body: BulkAssignInput) =>
  api.post<Schemas["PlansAssigned"]>(`${ASSIGNMENTS_PATH}/bulk`, body);
