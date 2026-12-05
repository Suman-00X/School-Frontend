import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { Option } from "@/common/ui";
import type { ApiBody } from "@/common/api/contract";
import { plural } from "@/common/utils/format";

/* One due date of a plan; shares add up to 100, the last absorbs rounding */
export type Installment = { id: string; sequence: number; name: string; dueDate: string; sharePercent: number };

/* How a year's fee is spread over the year (belongs to one academic year, D-17) */
export type InstallmentPlan = {
  id: string;
  academicYearId: string;
  name: string;
  description: string | null;
  installments: Installment[];
  installmentCount: number;
  /* Invoices have been issued under it: its installments are locked */
  inUse: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PlanInput = ApiBody<"/finance/installment-plans", "post">;
export type InstallmentInput = PlanInput["installments"][number];
export type PlanChanges = ApiBody<"/finance/installment-plans/{installmentPlanId}", "patch">;

export const PLANS_PATH = "/finance/installment-plans";
export const ASSIGNMENTS_PATH = "/finance/plan-assignments";
export const MAX_INSTALLMENTS = 24;

export const createPlan = (body: PlanInput) => api.post<InstallmentPlan>(PLANS_PATH, body);
export const updatePlan = ({ id, ...body }: PlanChanges & { id: string }) => api.patch<InstallmentPlan>(`${PLANS_PATH}/${id}`, body);
export const removePlan = (id: string) => api.delete<unknown>(`${PLANS_PATH}/${id}`);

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
    queryFn: async () => {
      const rows: InstallmentPlan[] = [];
      for (let page = 1; page <= 5; page++) {
        const res = await api.get<InstallmentPlan[]>(PLANS_PATH, { page, limit: 100 });
        rows.push(...res.data);
        if (!res.meta || page >= res.meta.totalPages) break;
      }
      return rows;
    }
  });
  const options = useMemo<Option[]>(
    () => (q.data ?? []).map(p => ({ value: p.id, label: p.name, description: installmentsLabel(p.installmentCount) })),
    [q.data]
  );
  const byId = useMemo(() => new Map((q.data ?? []).map(p => [p.id, p])), [q.data]);
  return { allowed, plans: q.data ?? [], options, byId, isLoading: q.isLoading };
}

/* ---- plan assignments (which plan each student pays by this year) ---- */

export type PlanAssignment = {
  id: string;
  studentId: string;
  academicYearId: string;
  installmentPlanId: string;
  assignedBy: string | null;
  assignedByName: string | null;
  updatedAt: string;
  plan: { id: string; name: string };
  student: { id: string; studentCode: string; admissionNumber: string; user: { firstName: string; lastName: string } };
};

type InvoiceRef = { id: string; invoiceNumber?: string };

export type AssignResult = {
  changed: number;
  invoicesCancelled: InvoiceRef[];
  invoicesIssued: InvoiceRef[];
  installmentPlan: { id: string; name: string; installmentCount: number } | null;
  studentName?: string;
  students?: number;
  scope?: string | null;
};

/* installmentPlanId null: back to each fee structure's default plan */
export const assignPlan = (body: ApiBody<"/finance/plan-assignments", "post">) => api.post<AssignResult>(ASSIGNMENTS_PATH, body);

/* Exactly one scope (the API checks it; the type says it too) */
export type BulkScope = { sectionId: string } | { classId: string } | { studentIds: string[] };
type BulkAssignInput = ApiBody<"/finance/plan-assignments/bulk", "post"> & BulkScope;
export const assignPlanBulk = (body: BulkAssignInput) => api.post<AssignResult>(`${ASSIGNMENTS_PATH}/bulk`, body);
