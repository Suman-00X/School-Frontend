import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, LONG_REQUEST_TIMEOUT_MS } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import type { AttendanceStatus } from "../../shared/utils/format";

export const COMPONENTS_PATH = "/hr/salary-components";
export const SALARIES_PATH = "/hr/employee-salaries";
export const RUNS_PATH = "/hr/payroll-runs";
export const PAYSLIPS_PATH = "/hr/payslips";

export const COMPONENT_KINDS = ["EARNING", "DEDUCTION"] as const;
export const CALCULATIONS = ["FIXED", "PERCENT_OF_BASIC"] as const;
export type ComponentKind = (typeof COMPONENT_KINDS)[number];
export type Calculation = (typeof CALCULATIONS)[number];

export type SalaryComponent = {
  id: string;
  code: string;
  name: string;
  kind: ComponentKind;
  calculation: Calculation;
  /* An amount (FIXED) or a percent of basic */
  defaultValue: number;
  description: string | null;
};

export type ComponentInput = ApiBody<"/hr/salary-components", "post">;
export type ComponentChanges = ApiBody<"/hr/salary-components/{componentId}", "patch">;

export type SalaryLine = {
  id: string;
  componentId: string;
  value: number;
  component: Pick<SalaryComponent, "id" | "code" | "name" | "kind" | "calculation">;
};

export type SalaryRevision = {
  id: string;
  userId: string;
  /* Always the 1st of a month */
  effectiveFrom: string;
  monthlyBasic: number;
  lines: SalaryLine[];
  /* Masked: XXXXXXXX9012 */
  bankAccountNumber: string | null;
  bankIfsc: string | null;
  panNumber: string | null;
  notes: string | null;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; role: string } | null;
  /* The revision in force today (by the school's date): the employee's current salary */
  isCurrent: boolean;
  /* Arrears it owes for finalized months (B13): amount once a run includes them, paidAt once
     that run is finalized */
  arrears?: {
    id: string;
    fromMonth: string;
    toMonth: string;
    amount: number | null;
    paidAt: string | null;
    run: { id: string; month: string; status: "DRAFT" | "FINALIZED" } | null;
  } | null;
};

/* One finalized month of an arrears working: its payslip under the new salary (due, same days
   and loss of pay) against what it paid */
export type ArrearsMonth = {
  month: string;
  payslipNumber: string | null;
  dueGross: number;
  paidGross: number;
  dueDeductions: number;
  paidDeductions: number;
};

/* Arrears as a dry run previews them: earning − deduction = amount paid */
export type ArrearsPreview = {
  fromMonth: string;
  toMonth: string;
  label: string;
  months: ArrearsMonth[];
  earning: number;
  deduction: number;
  amount: number;
};

export type SalaryPreview = {
  dryRun: true;
  userId: string;
  effectiveFrom: string;
  monthlyBasic: number;
  arrears: ArrearsPreview | null;
};

export type SalaryInput = ApiBody<"/hr/employee-salaries", "post">;
export type PayrollRunInput = ApiBody<"/hr/payroll-runs", "post">;
export type PayrollRun = {
  id: string;
  month: string;
  /* Only on single-run responses */
  monthLabel?: string;
  periodStart: string;
  periodEnd: string;
  status: "DRAFT" | "FINALIZED";
  employeeCount: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  computedAt: string | null;
  finalizedAt: string | null;
  notes: string | null;
  createdAt: string;
  /* Only after a run or a recalculation */
  withoutSalary?: { userId: string; name: string }[];
};

export type PayLine = {
  code: string;
  name: string;
  kind: ComponentKind;
  calculation: Calculation;
  value: number;
  amount: number;
  componentId: string | null;
  /* On an "Arrears …" line (code ARREARS): the revision and the months it pays for */
  arrears?: { salaryId: string; fromMonth: string; toMonth: string; months: ArrearsMonth[] };
};

export const ARREARS_CODE = "ARREARS";

export type Payslip = {
  id: string;
  runId: string;
  userId: string;
  month: string;
  payslipNumber: string | null;
  employeeName: string;
  employeeCode: string | null;
  role: string;
  designation: string | null;
  daysInMonth: number;
  paidDays: number;
  lopDays: number;
  attendance: Record<AttendanceStatus, number>;
  monthlyBasic: number;
  earnings: PayLine[];
  deductions: PayLine[];
  totalEarnings: number;
  lopAmount: number;
  grossPay: number;
  totalDeductions: number;
  netPay: number;
  bankAccountMasked: string | null;
  bankIfsc: string | null;
  panMasked: string | null;
  /* On GET /hr/payslips/:id */
  run?: { id: string; month: string; status: "DRAFT" | "FINALIZED"; finalizedAt: string | null };
};

export const createComponent = (body: ComponentInput) => api.post<SalaryComponent>(COMPONENTS_PATH, body);
export const updateComponent = ({ id, ...body }: ComponentChanges & { id: string }) =>
  api.patch<SalaryComponent>(`${COMPONENTS_PATH}/${id}`, body);
export const removeComponent = (id: string) => api.delete<null>(`${COMPONENTS_PATH}/${id}`);

export const createSalary = (body: SalaryInput) => api.post<SalaryRevision>(SALARIES_PATH, body);
/* The same checks as saving, and the arrears it would pay; nothing is saved */
export const previewSalary = (body: SalaryInput, signal?: AbortSignal) =>
  api.post<SalaryPreview>(SALARIES_PATH, { ...body, dryRun: true }, { signal });

export const runPayroll = (body: PayrollRunInput) =>
  api.post<PayrollRun>(RUNS_PATH, body, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });
export const recalculateRun = (id: string) =>
  api.post<PayrollRun>(`${RUNS_PATH}/${id}/recalculation`, undefined, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });
/* A draft run made by mistake, with its draft payslips (a finalized run cannot be deleted) */
export const deleteRun = (id: string) => api.delete<null>(`${RUNS_PATH}/${id}`);
export const finalizeRun = (id: string) =>
  api.post<PayrollRun>(`${RUNS_PATH}/${id}/finalization`, undefined, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });

export const downloadPayslip = (id: string) => api.download(`${PAYSLIPS_PATH}/${id}/pdf`, undefined, "payslip.pdf");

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
    queryFn: () => fetchAll<Payslip>(`${RUNS_PATH}/${runId}/payslips`, {}, { maxRows: 5000 })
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
