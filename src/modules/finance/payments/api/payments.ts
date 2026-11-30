import { api, isApiError, type ErrorDetail, type Query } from "@/common/api";
import { useApiGet, useApiList } from "@/common/hooks";
import type { OfflineMethod, PaymentMethod, PaymentStatus, RefundMethod, StudentBrief } from "../../shared/api/records";
import type { Refund } from "./refunds";

export const PAYMENTS_PATH = "/finance/payments";

/* GET /finance/payments rows and GET /finance/payments/:paymentId */
export type Payment = {
  id: string;
  invoiceId: string;
  studentId: string;
  amount: number;
  /* More than the invoice's balance, kept as the student's credit */
  excessAmount: number;
  refundedAmount: number;
  /* The invoice's balance right after this payment */
  balanceAfter: number | null;
  method: PaymentMethod;
  status: PaymentStatus;
  receiptNumber: string | null;
  paidAt: string | null;
  reference: string | null;
  gatewayProvider: string | null;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  receivedBy: string | null;
  receivedByName: string | null;
  notes: string | null;
  /* A void (status VOIDED): who, when, why */
  voidedBy?: string | null;
  voidedByName?: string | null;
  voidedAt?: string | null;
  voidReason?: string | null;
  /* Why an administrator dated it before the back-dating window */
  backdateReason?: string | null;
  /* An online payment the gateway reported differently from its order: not settled, for finance staff to check */
  reviewReason?: string | null;
  createdAt: string;
  invoice: {
    id: string;
    invoiceNumber: string;
    subtotal: number;
    discount: number;
    lateFee: number;
    total: number;
    amountPaid: number;
    balance: number;
    status: string;
  } | null;
  student: StudentBrief | null;
};

export type PaymentFilters = {
  studentId?: string;
  invoiceId?: string;
  /* The user who received it */
  receivedBy?: string;
  method?: string;
  status?: string;
  /* "true": online payments the gateway reported differently from their order */
  needsReview?: string;
  from?: string;
  to?: string;
  /* ?sort= (paidAt, receiptNumber, student, amount, method, status) */
  sort?: string;
  page?: number;
  limit?: number;
};

export const usePayments = (filters: PaymentFilters) => useApiList<Payment>(PAYMENTS_PATH, filters as Query);

export const usePayment = (paymentId: string | null) => useApiGet<Payment>(paymentId ? `${PAYMENTS_PATH}/${paymentId}` : null);

export type OfflinePaymentInput = {
  invoiceId: string;
  amount: number;
  method: OfflineMethod;
  reference?: string;
  paidAt?: string;
  /* An administrator's reason for a date before the school's back-dating window */
  backdateReason?: string;
  notes?: string;
  /* Record it although it looks like a payment already recorded (the API answered 409) */
  confirmDuplicate?: boolean;
  /* One per submission: a retry of the same request returns the first payment */
  idempotencyKey?: string;
};

export const recordPayment = ({ invoiceId, idempotencyKey, ...body }: OfflinePaymentInput) =>
  api.post<Payment>(`/finance/invoices/${invoiceId}/payments`, body, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined);

/* The API's 409 for a counter payment that repeats one just recorded: the earlier receipt */
export const duplicateOf = (err: unknown): { receiptNumber: string | null; amount: number; method: string } | null => {
  if (!isApiError(err) || err.status !== 409) return null;
  const detail = err.details.find(d => d.field === "confirmDuplicate") as (ErrorDetail & { duplicateOf?: { receiptNumber: string | null; amount: number; method: string } }) | undefined;
  return detail?.duplicateOf ?? null;
};

/* Administrator: undo a counter payment recorded by mistake (the invoice owes it again; the receipt is marked VOID) */
export const voidPayment = ({ paymentId, reason }: { paymentId: string; reason: string }) => api.post<Payment>(`${PAYMENTS_PATH}/${paymentId}/void`, { reason });

/* A counter payment can be voided; an online one is refunded (the gateway holds the money) */
export const voidable = (p: Pick<Payment, "status" | "method" | "refundedAmount" | "excessAmount">) =>
  p.status === "SUCCEEDED" && p.method !== "ONLINE" && !p.refundedAmount && !p.excessAmount;

/* The receipt PDF (successful payments; a voided one is marked VOID) */
export const downloadReceipt = (p: Pick<Payment, "id" | "receiptNumber">) =>
  api.download(`${PAYMENTS_PATH}/${p.id}/receipt`, undefined, `${p.receiptNumber ?? "receipt"}.pdf`);

export type PaymentRefundInput = { paymentId: string; amount?: number; method?: RefundMethod; reason: string; reference?: string; idempotencyKey?: string };

export const refundPayment = ({ paymentId, idempotencyKey, ...body }: PaymentRefundInput) =>
  api.post<Refund>(`${PAYMENTS_PATH}/${paymentId}/refunds`, body, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined);

/* Still refundable on a payment */
export const refundable = (p: Pick<Payment, "amount" | "refundedAmount">) => Math.round((p.amount - (p.refundedAmount ?? 0)) * 100) / 100;
