import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, LONG_REQUEST_TIMEOUT_MS, type Query, segment } from "@/common/api";
import { useApiGet, useApiList, useApiMutation } from "@/common/hooks";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";

export const INVOICES_PATH = "/finance/invoices";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* One fee head of an invoice: gross, concessions and net */
export type InvoiceLine = Schemas["InvoiceLine"];
export type InvoiceKind = Invoice["kind"];
export type InvoiceLineType = InvoiceLine["lineType"];

/* GET /finance/invoices rows (lines included) */
export type Invoice = Schemas["Invoice"];

/* A payment row embedded in an invoice or a statement (staff names only on an invoice) */
export type InvoicePayment = Schemas["PaymentRecord"];

/* Student credit used on the invoice */
export type CreditApplication = Schemas["StudentCreditEntry"];

/* GET /finance/invoices/:invoiceId */
export type InvoiceDetail = Schemas["InvoiceDetail"];

export type InvoiceFilters = ApiQuery<"/finance/invoices">;

export const useInvoices = (filters: InvoiceFilters, enabled = true) =>
  useApiList<Invoice>(INVOICES_PATH, filters as Query, { enabled });

export const useInvoice = (invoiceId: string | null) =>
  useApiGet<InvoiceDetail>(invoiceId ? `${INVOICES_PATH}/${segment(invoiceId)}` : null);

/* Every finance read can change after a money write (invoice, payments, statement, credit, ledger) */
export const FINANCE_READS = ["/finance/"];

export type GenerationInput = ApiBody<"/finance/invoices/generation", "post">;

/* 201: issued in the request (up to 200 students) */
export type GenerationResult = Schemas["InvoiceGenerationResult"];

/* 202: a larger generation, queued as a background run (GET /finance/invoices/generation-runs/:runId) */
export type GenerationRun = Schemas["InvoiceGenerationRun"];
export type GenerationRunStatus = GenerationRun["status"];
export const RUNNING_GENERATION: GenerationRunStatus[] = ["QUEUED", "RUNNING"];

export const isGenerationRun = (data: GenerationResult | GenerationRun): data is GenerationRun => "status" in data;

export const generateInvoices = (body: GenerationInput) =>
  api.post<GenerationResult | GenerationRun>(`${INVOICES_PATH}/generation`, body, {
    timeoutMs: LONG_REQUEST_TIMEOUT_MS
  });

/* 200 with dryRun (U7): how many students and invoices, and the total, nothing written */
export type GenerationPreview = Schemas["InvoiceGenerationPreview"];
export type GenerationPreviewInput = Omit<GenerationInput, "dryRun" | "background" | "issueDate" | "notes">;
export const useGenerationPreview = (body: GenerationPreviewInput | null) =>
  useQuery({
    queryKey: [`${INVOICES_PATH}/generation`, "preview", body],
    enabled: !!body,
    staleTime: 0,
    queryFn: async ({ signal }) =>
      (
        await api.post<GenerationPreview>(
          `${INVOICES_PATH}/generation`,
          { ...body!, dryRun: true },
          { signal, timeoutMs: LONG_REQUEST_TIMEOUT_MS }
        )
      ).data
  });

/* Polls every 2 s while the run is queued or running */
export const useGenerationRun = (runId: string | null) =>
  useQuery({
    queryKey: [`${INVOICES_PATH}/generation-runs/${runId}`],
    enabled: !!runId,
    queryFn: async ({ signal }) =>
      (await api.get<GenerationRun>(`${INVOICES_PATH}/generation-runs/${segment(runId!)}`, undefined, { signal })).data,
    refetchInterval: q => (q.state.data && RUNNING_GENERATION.includes(q.state.data.status) ? 2000 : false)
  });

/* Ad hoc charges (AUD-032): one invoice per student with these lines */
export type ChargeInput = ApiBody<"/finance/invoices", "post">;
export type ChargeResult = Schemas["InvoiceChargeResult"];
/* The dialog's key: a retried or double-clicked submit issues the invoices once */
const keyed = (idempotencyKey?: string) => (idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {});
export const chargeStudents = ({ idempotencyKey, ...body }: ChargeInput & { idempotencyKey?: string }) =>
  api.post<ChargeResult>(INVOICES_PATH, body, keyed(idempotencyKey));

/* Year end (AUD-032): unpaid balances of one year into a later one */
export type CarryForwardInput = ApiBody<"/finance/invoices/carry-forward", "post">;
export type CarryForwardResult = Schemas["InvoiceCarryForwardResult"];
export type CarriedStudent = CarryForwardResult["carried"][number];
export const carryForward = ({ idempotencyKey, ...body }: CarryForwardInput & { idempotencyKey?: string }) =>
  api.post<CarryForwardResult>(`${INVOICES_PATH}/carry-forward`, body, {
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
    ...keyed(body.dryRun ? undefined : idempotencyKey)
  });

/* The invoice without its lines; an arrears invoice also names the invoices open again */
export type CancelledInvoice = Schemas["CancelledInvoice"];

export const cancelInvoice = ({
  invoiceId,
  ...body
}: { invoiceId: string } & ApiBody<"/finance/invoices/{invoiceId}/cancellation", "post">) =>
  api.post<CancelledInvoice>(`${INVOICES_PATH}/${segment(invoiceId)}/cancellation`, body);

export const waiveLateFee = ({
  invoiceId,
  ...body
}: { invoiceId: string } & ApiBody<"/finance/invoices/{invoiceId}/late-fee-waiver", "post">) =>
  api.post<InvoiceDetail>(`${INVOICES_PATH}/${segment(invoiceId)}/late-fee-waiver`, body);

export const reinstateLateFee = (invoiceId: string) =>
  api.delete<InvoiceDetail>(`${INVOICES_PATH}/${segment(invoiceId)}/late-fee-waiver`);

export const useInvoiceMutation = <V, D>(fn: (v: V) => Promise<{ data: D; message: string }>) =>
  useApiMutation(fn, { invalidate: FINANCE_READS });

/* ---- the student's statement (FI-11, FI-08) ---- */

export type StatementRefund = Schemas["PaymentRefundRecord"];
export type StatementConcession = Schemas["FeeStatementConcession"];
export type Statement = Schemas["FeeStatement"];
/* Paid before the school moved in (AUD-031): for reference, not in the totals */
export type PastPayment = Schemas["PastFeePayment"];

/* The previous year's result stays on screen while another year loads */
export const useStatement = (studentId: string | null, academicYearId?: string) =>
  useQuery({
    queryKey: [`/finance/students/${studentId}/statement`, { academicYearId: academicYearId || undefined }],
    enabled: !!studentId,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      (
        await api.get<Statement>(
          `/finance/students/${segment(studentId!)}/statement`,
          { academicYearId: academicYearId || undefined },
          { signal }
        )
      ).data
  });

export const isOpen = (i: Pick<Invoice, "status">) => i.status === "ISSUED" || i.status === "PARTIALLY_PAID";
