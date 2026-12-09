import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, LONG_REQUEST_TIMEOUT_MS, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const COMPONENTS_PATH = "/hr/salary-components";
export const SALARIES_PATH = "/hr/employee-salaries";
export const RUNS_PATH = "/hr/payroll-runs";
export const PAYSLIPS_PATH = "/hr/payslips";

export const COMPONENT_KINDS = ["EARNING", "DEDUCTION"] as const;
export const CALCULATIONS = ["FIXED", "PERCENT_OF_BASIC"] as const;
export type ComponentKind = (typeof COMPONENT_KINDS)[number];
export type Calculation = (typeof CALCULATIONS)[number];

/* Types generated from the API's OpenAPI document (npm run api:types).
   defaultValue: an amount (FIXED) or a percent of basic. usedInRevisions (lists and the detail):
   salary revisions using it, so it can't be removed */
export type SalaryComponent = Schemas["SalaryComponent"] &
  Partial<Pick<Schemas["SalaryComponentUsage"], "usedInRevisions">>;

export type ComponentInput = ApiBody<"/hr/salary-components", "post">;
export type ComponentChanges = ApiBody<"/hr/salary-components/{componentId}", "patch">;

/* A revision: effectiveFrom is always the 1st of a month; bank account and PAN are masked
   (XXXXXXXX9012); isCurrent: the revision in force today; arrears: what it owes for finalized
   months (amount once a run includes them, paidAt once that run is finalized) */
export type SalaryRevision = Schemas["SalaryRevision"];
export type SalaryLine = SalaryRevision["lines"][number];

/* One finalized month of an arrears working: its payslip under the new salary (due, same days
   and loss of pay) against what it paid */
export type ArrearsMonth = Schemas["ArrearsMonth"];

/* Arrears as a dry run previews them: earning − deduction = amount paid */
export type ArrearsPreview = Schemas["ArrearsPreview"];

export type SalaryPreview = Schemas["SalaryPreview"];

export type SalaryInput = ApiBody<"/hr/employee-salaries", "post">;
export type PayrollRunInput = ApiBody<"/hr/payroll-runs", "post">;
/* monthLabel and unmarked (working days its payslips have no attendance mark for; unmarked
   days are paid) are on single-run answers; withoutSalary after a run or a recalculation */
export type PayrollRun = Schemas["PayrollRun"] &
  Partial<Pick<Schemas["PayrollRunComputed"], "monthLabel" | "unmarked" | "withoutSalary">>;

/* On an "Arrears …" line (code ARREARS): the revision and the months it pays for */
export type PayLine = Schemas["PayLine"];

export const ARREARS_CODE = "ARREARS";

/* run: on GET /hr/payslips/:id and the employee's own payslips */
export type Payslip = Schemas["Payslip"] & Partial<Pick<Schemas["PayslipWithRun"], "run">>;

export const createComponent = (body: ComponentInput) => api.post<SalaryComponent>(COMPONENTS_PATH, body);
export const updateComponent = ({ id, ...body }: ComponentChanges & { id: string }) =>
  api.patch<SalaryComponent>(`${COMPONENTS_PATH}/${segment(id)}`, body);
export const removeComponent = (id: string) => api.delete<null>(`${COMPONENTS_PATH}/${segment(id)}`);

export const createSalary = (body: SalaryInput) => api.post<Schemas["SalaryRevisionSaved"]>(SALARIES_PATH, body);
/* The same checks as saving, and the arrears it would pay; nothing is saved */
export const previewSalary = (body: SalaryInput, signal?: AbortSignal) =>
  api.post<SalaryPreview>(SALARIES_PATH, { ...body, dryRun: true }, { signal });

export const runPayroll = (body: PayrollRunInput) =>
  api.post<PayrollRun>(RUNS_PATH, body, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });
export const recalculateRun = (id: string) =>
  api.post<PayrollRun>(`${RUNS_PATH}/${segment(id)}/recalculation`, undefined, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });
/* A draft run made by mistake, with its draft payslips (a finalized run cannot be deleted) */
export const deleteRun = (id: string) => api.delete<null>(`${RUNS_PATH}/${segment(id)}`);
export const finalizeRun = (id: string) =>
  api.post<PayrollRun>(`${RUNS_PATH}/${segment(id)}/finalization`, undefined, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });

export const downloadPayslip = (id: string) =>
  api.download(`${PAYSLIPS_PATH}/${segment(id)}/pdf`, undefined, "payslip.pdf");

/* Every component (the list is short), for pickers and labels */
export function useAllComponents() {
  return useQuery({
    queryKey: [COMPONENTS_PATH, "all"],
    staleTime: 60_000,
    queryFn: () => fetchAll<SalaryComponent>(COMPONENTS_PATH, {}, { maxRows: 500 })
  });
}

/* Every revision, grouped per employee by the salaries page; each says whether it is current
   (?current=true would list only the current ones) */
export function useAllSalaries(enabled = true) {
  return useQuery({
    queryKey: [SALARIES_PATH, "all"],
    enabled,
    queryFn: () => fetchAll<SalaryRevision>(SALARIES_PATH, {}, { maxRows: 5000 })
  });
}

/* The latest month whose payroll is finalized ("2026-11"), or null: salary revisions start after it */
export function useLastFinalizedMonth(enabled = true) {
  return useQuery({
    queryKey: [RUNS_PATH, "last-finalized"],
    enabled,
    queryFn: async ({ signal }) =>
      (await api.get<PayrollRun[]>(RUNS_PATH, { status: "FINALIZED", limit: 1 }, { signal })).data[0]?.month ?? null
  });
}

/* Every payslip of a run (the payslip page steps through them) */
export function useRunPayslips(runId: string | undefined) {
  return useQuery({
    queryKey: [RUNS_PATH, runId, "payslips", "all"],
    enabled: !!runId,
    queryFn: () => fetchAll<Payslip>(`${RUNS_PATH}/${segment(runId!)}/payslips`, {}, { maxRows: 5000 })
  });
}

/* Gross, deductions and net of a revision, as payroll computes them before loss of pay */
export function revisionTotals(
  basic: number,
  lines: { kind: ComponentKind; calculation: Calculation; value: number }[]
) {
  let earnings = basic;
  let deductions = 0;
  for (const l of lines) {
    const amount = lineAmount(basic, l.calculation, l.value);
    if (l.kind === "EARNING") earnings += amount;
    else deductions += amount;
  }
  return { gross: round2(earnings), deductions: round2(deductions), net: round2(Math.max(0, earnings - deductions)) };
}

/* Same rounding as the server: percent of basic in paise, half up */
export const lineAmount = (basic: number, calculation: Calculation, value: number) =>
  calculation === "PERCENT_OF_BASIC" ? Math.round((Math.round(basic * 100) * value) / 100) / 100 : value;

const round2 = (n: number) => Math.round(n * 100) / 100;
