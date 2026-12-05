import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, LONG_REQUEST_TIMEOUT_MS, type Query } from "@/common/api";
import { useApiGet, useApiList, useApiMutation } from "@/common/hooks";
import type { InvoiceStatus, StudentBrief } from "../../shared/api/records";

export const INVOICES_PATH = "/finance/invoices";

export type InvoiceLine = {
  id: string;
  feeHeadId: string;
  description: string;
  amount: number;
  discount: number;
  netAmount: number;
  feeHead: { id: string; name: string; code: string } | null;
  concessions: { concessionId: string; name: string; amount: number }[];
  /* FEE: a fee head's charge; OPENING_BALANCE / PREVIOUS_DUES: dues brought in or carried */
  lineType?: InvoiceLineType;
  carriedFromInvoiceId?: string | null;
};

export type InvoiceKind = "STRUCTURE" | "AD_HOC" | "OPENING_BALANCE" | "ARREARS";
export type InvoiceLineType = "FEE" | "OPENING_BALANCE" | "PREVIOUS_DUES";

/* GET /finance/invoices rows (lines included) */
export type Invoice = {
  id: string;
  invoiceNumber: string;
  studentId: string;
  academicYearId: string;
  feeStructureId: string | null;
  kind?: InvoiceKind;
  /* CARRIED_FORWARD: the later year's invoice that took over the balance */
  carriedForwardToInvoiceId?: string | null;
  installmentPlanId: string | null;
  planInstallmentId: string | null;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  discount: number;
  lateFee: number;
  total: number;
  amountPaid: number;
  balance: number;
  status: InvoiceStatus;
  notes: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  lateFeeWaivedAmount: number;
  lines: InvoiceLine[];
  installment: { id: string; name: string; sequence: number; dueDate: string; sharePercent: number } | null;
  plan: { id: string; name: string } | null;
  structure: { id: string; name: string } | null;
  student: StudentBrief | null;
  isOverdue: boolean;
  concessions: { concessionId: string; name: string; amount: number }[];
  lateFeeWaiver: { amount: number; reason: string; waivedAt: string; waivedBy: string; waivedByName?: string | null } | null;
  createdAt: string;
};

/* What a payment row looks like when embedded in an invoice or a statement */
export type InvoicePayment = {
  id: string;
  invoiceId: string;
  studentId: string;
  amount: number;
  excessAmount: number;
  refundedAmount: number;
  balanceAfter: number | null;
  method: string;
  status: string;
  receiptNumber: string | null;
  paidAt: string | null;
  reference: string | null;
  receivedBy: string | null;
  receivedByName?: string | null;
  notes: string | null;
  createdAt: string;
};

export type CreditApplication = {
  id: string;
  entryType: string;
  amount: number;
  invoiceId: string | null;
  notes: string | null;
  createdAt: string;
  createdBy?: string | null;
};

/* GET /finance/invoices/:invoiceId */
export type InvoiceDetail = Invoice & { payments: InvoicePayment[]; creditApplications: CreditApplication[] };

export type InvoiceFilters = {
  status?: string;
  kind?: string;
  studentId?: string;
  feeStructureId?: string;
  installmentPlanId?: string;
  overdue?: string;
  /* ?sort= (invoiceNumber, student, dueDate, total, amountPaid, balance, status…) */
  sort?: string;
  page?: number;
  limit?: number;
};

export const useInvoices = (filters: InvoiceFilters, enabled = true) => useApiList<Invoice>(INVOICES_PATH, filters as Query, { enabled });

export const useInvoice = (invoiceId: string | null) => useApiGet<InvoiceDetail>(invoiceId ? `${INVOICES_PATH}/${invoiceId}` : null);

/* Every finance read can change after a money write (invoice, payments, statement, credit, ledger) */
export const FINANCE_READS = ["/finance/"];

export type GenerationInput = {
  feeStructureId: string;
  sectionId?: string;
  studentIds?: string[];
  throughDate?: string;
  issueDate?: string;
  notes?: string;
};

type PlanCount = { installmentPlanId?: string; name: string; invoices: number };

/* 201: issued in the request (up to 200 students) */
export type GenerationResult = {
  runId: string;
  created: number;
  skipped: number;
  throughDate: string;
  byPlan: PlanCount[];
};

export type GenerationRunStatus = "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
export const RUNNING_GENERATION: GenerationRunStatus[] = ["QUEUED", "RUNNING"];

/* 202: a larger generation, queued as a background run (GET /finance/invoices/generation-runs/:runId) */
export type GenerationRun = {
  id: string;
  status: GenerationRunStatus;
  feeStructureId: string;
  throughDate: string;
  issueDate: string;
  studentsTotal: number;
  studentsDone: number;
  progress: number;
  created: number;
  skipped: number;
  byPlan: PlanCount[] | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export const isGenerationRun = (data: GenerationResult | GenerationRun): data is GenerationRun => "status" in data;

export const generateInvoices = (body: GenerationInput) =>
  api.post<GenerationResult | GenerationRun>(`${INVOICES_PATH}/generation`, body, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });

/* Polls every 2 s while the run is queued or running */
export const useGenerationRun = (runId: string | null) =>
  useQuery({
    queryKey: [`${INVOICES_PATH}/generation-runs/${runId}`],
    enabled: !!runId,
    queryFn: async ({ signal }) => (await api.get<GenerationRun>(`${INVOICES_PATH}/generation-runs/${runId}`, undefined, { signal })).data,
    refetchInterval: q => (q.state.data && RUNNING_GENERATION.includes(q.state.data.status) ? 2000 : false)
  });

/* Ad hoc charges (AUD-032): one invoice per student with these lines */
export type ChargeInput = {
  studentIds: string[];
  academicYearId?: string;
  issueDate?: string;
  dueDate: string;
  lines: { feeHeadId: string; amount: number; description?: string }[];
  notes?: string;
};
export type ChargeResult = {
  created: number;
  academicYearId: string;
  invoices: { id: string; invoiceNumber: string; studentId: string; total: number }[];
};
/* The dialog's key: a retried or double-clicked submit issues the invoices once */
const keyed = (idempotencyKey?: string) => (idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {});
export const chargeStudents = ({ idempotencyKey, ...body }: ChargeInput & { idempotencyKey?: string }) =>
  api.post<ChargeResult>(INVOICES_PATH, body, keyed(idempotencyKey));

/* Year end (AUD-032): unpaid balances of one year into a later one */
export type CarryForwardInput = {
  fromAcademicYearId: string;
  toAcademicYearId?: string;
  dueDate?: string;
  issueDate?: string;
  studentIds?: string[];
  dryRun?: boolean;
};
export type CarriedStudent = {
  studentId: string;
  studentName: string;
  admissionNumber: string | null;
  invoices: { id: string; invoiceNumber: string; dueDate: string; balance: number }[];
  amount: number;
  arrearsInvoice?: { id: string; invoiceNumber: string; dueDate: string };
};
export type CarryForwardResult = {
  fromAcademicYearId: string;
  toAcademicYearId: string;
  students: number;
  invoices: number;
  total: number;
  dryRun: boolean;
  carried: CarriedStudent[];
};
export const carryForward = ({ idempotencyKey, ...body }: CarryForwardInput & { idempotencyKey?: string }) =>
  api.post<CarryForwardResult>(`${INVOICES_PATH}/carry-forward`, body, {
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
    ...keyed(body.dryRun ? undefined : idempotencyKey)
  });

export const cancelInvoice = ({ invoiceId, reason }: { invoiceId: string; reason: string }) =>
  api.post<Invoice>(`${INVOICES_PATH}/${invoiceId}/cancellation`, { reason });

export const waiveLateFee = ({ invoiceId, reason }: { invoiceId: string; reason: string }) =>
  api.post<Invoice>(`${INVOICES_PATH}/${invoiceId}/late-fee-waiver`, { reason });

export const reinstateLateFee = (invoiceId: string) => api.delete<Invoice>(`${INVOICES_PATH}/${invoiceId}/late-fee-waiver`);

export const useInvoiceMutation = <V, D>(fn: (v: V) => Promise<{ data: D; message: string }>) => useApiMutation(fn, { invalidate: FINANCE_READS });

/* ---- the student's statement (FI-11, FI-08) ---- */

export type StatementRefund = {
  id: string;
  refundNumber: string | null;
  paymentId: string | null;
  invoiceId: string | null;
  amount: number;
  method: string;
  status: string;
  reason: string | null;
  createdAt: string;
};

export type StatementConcession = {
  grantId: string;
  concessionId: string;
  name: string;
  category: string;
  concessionType: "PERCENT" | "FIXED";
  value: number;
  reason: string | null;
  amount: number;
};

export type Statement = {
  studentId: string;
  academicYearId: string;
  installmentPlan: { id: string; name: string; installmentCount: number } | null;
  concessions: StatementConcession[];
  totals: {
    gross: number;
    concessions: number;
    lateFees: number;
    lateFeesWaived: number;
    billed: number;
    paid: number;
    refunded: number;
    balance: number;
    /* Dues of this year moved into a later year (owed there) */
    carriedForward?: number;
    overdue: number;
  };
  credit: { balance: number };
  invoices: Invoice[];
  payments: InvoicePayment[];
  refunds: StatementRefund[];
  /* Paid before the school moved in (AUD-031): for reference, not in the totals */
  pastPayments?: PastPayment[];
};

export type PastPayment = {
  id: string;
  paidOn: string;
  amount: number;
  receiptNumber: string | null;
  method: string | null;
  description: string | null;
};

/* The previous year's result stays on screen while another year loads */
export const useStatement = (studentId: string | null, academicYearId?: string) =>
  useQuery({
    queryKey: [`/finance/students/${studentId}/statement`, { academicYearId: academicYearId || undefined }],
    enabled: !!studentId,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      (await api.get<Statement>(`/finance/students/${studentId}/statement`, { academicYearId: academicYearId || undefined }, { signal })).data
  });

export const isOpen = (i: Pick<Invoice, "status">) => i.status === "ISSUED" || i.status === "PARTIALLY_PAID";
