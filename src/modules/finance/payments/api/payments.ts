import { api, isApiError, type ErrorDetail, type Query, segment } from "@/common/api";
import { useApiGet, useApiList } from "@/common/hooks";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";
import type { Refund } from "./refunds";

export const PAYMENTS_PATH = "/finance/payments";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /finance/payments rows, GET /finance/payments/:paymentId and every payment write */
export type Payment = Schemas["Payment"];

export type PaymentFilters = ApiQuery<"/finance/payments">;

export const usePayments = (filters: PaymentFilters) => useApiList<Payment>(PAYMENTS_PATH, filters as Query);

export const usePayment = (paymentId: string | null) =>
  useApiGet<Payment>(paymentId ? `${PAYMENTS_PATH}/${segment(paymentId)}` : null);

export type OfflinePaymentInput = ApiBody<"/finance/invoices/{invoiceId}/payments", "post"> & {
  invoiceId: string;
  /* One per submission: a retry of the same request returns the first payment */
  idempotencyKey?: string;
};

export const recordPayment = ({ invoiceId, idempotencyKey, ...body }: OfflinePaymentInput) =>
  api.post<Payment>(
    `/finance/invoices/${segment(invoiceId)}/payments`,
    body,
    idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined
  );

/* The API's 409 for a counter payment that repeats one just recorded: the earlier receipt */
export const duplicateOf = (err: unknown): { receiptNumber: string | null; amount: number; method: string } | null => {
  if (!isApiError(err) || err.status !== 409) return null;
  const detail = err.details.find(d => d.field === "confirmDuplicate") as
    (ErrorDetail & { duplicateOf?: { receiptNumber: string | null; amount: number; method: string } }) | undefined;
  return detail?.duplicateOf ?? null;
};

/* Administrator: undo a counter payment recorded by mistake (the invoice owes it again; the receipt is marked VOID) */
export const voidPayment = ({
  paymentId,
  ...body
}: { paymentId: string } & ApiBody<"/finance/payments/{paymentId}/void", "post">) =>
  api.post<Payment>(`${PAYMENTS_PATH}/${segment(paymentId)}/void`, body);

/* A counter payment can be voided; an online one is refunded (the gateway holds the money) */
export const voidable = (p: Pick<Payment, "status" | "method" | "refundedAmount" | "excessAmount">) =>
  p.status === "SUCCEEDED" && p.method !== "ONLINE" && !p.refundedAmount && !p.excessAmount;

/* The receipt PDF (successful payments; a voided one is marked VOID) */
export const downloadReceipt = (p: Pick<Payment, "id" | "receiptNumber">) =>
  api.download(`${PAYMENTS_PATH}/${segment(p.id)}/receipt`, undefined, `${p.receiptNumber ?? "receipt"}.pdf`);

export type PaymentRefundInput = ApiBody<"/finance/payments/{paymentId}/refunds", "post"> & {
  paymentId: string;
  idempotencyKey?: string;
};

export const refundPayment = ({ paymentId, idempotencyKey, ...body }: PaymentRefundInput) =>
  api.post<Refund>(
    `${PAYMENTS_PATH}/${segment(paymentId)}/refunds`,
    body,
    idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined
  );

/* Still refundable on a payment */
export const refundable = (p: Pick<Payment, "amount" | "refundedAmount">) =>
  Math.round((p.amount - (p.refundedAmount ?? 0)) * 100) / 100;
