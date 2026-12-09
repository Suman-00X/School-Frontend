import { api, segment } from "@/common/api";
import type { ApiBody, ApiData, Schemas } from "@/common/api/contract";
import { studentPath } from "../../shared/api/students";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* The family views of the finance records: no staff identities, notes, reasons or gateway ids
   (backend AR-CQF-1) */
export type InvoiceStatus = Invoice["status"];
export type InvoiceLine = Invoice["lines"][number];
export type Invoice = Schemas["FamilyInvoice"];
/* A successful payment on the statement or an invoice (statusNote explains a status that needs it) */
export type Payment = Schemas["FamilyPayment"];
/* Families see refunds once approved (PENDING, PROCESSED, FAILED; statusNote says what happens next) */
export type Refund = Schemas["FamilyRefund"];
export type CreditEntry = Schemas["FamilyCreditEntry"];

/* GET /me/students/:studentId/fees: the year's statement, with whether the school takes payments online */
export type Statement = Schemas["PortalFeeStatement"];

/* GET /me/students/:studentId/invoices/:invoiceId */
export type InvoiceDetail = Schemas["PortalInvoiceDetail"];

/* Shown where Pay would be when the school takes no online payments */
export const PAY_AT_COUNTER = "Pay at the school's fee counter";

/* What the gateway's checkout needs */
export type PaymentOrder = Schemas["PaymentOrder"];

export const feesPath = (studentId: string) => `${studentPath(studentId)}/fees`;
export const invoicePath = (studentId: string, invoiceId: string) =>
  `${studentPath(studentId)}/invoices/${segment(invoiceId)}`;
/* The page routes (the API's invoice path is …/invoices/:id) */
export const invoicePagePath = (studentId: string, invoiceId: string) => `${feesPath(studentId)}/invoices/${invoiceId}`;

/* idempotencyKey: one per Pay (a repeat of the same request gets the same order and receipt back) */
const keyed = (idempotencyKey?: string) =>
  idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined;

/* amount left out: the whole balance */
export type StartPaymentInput = ApiBody<"/me/students/{studentId}/invoices/{invoiceId}/payment-orders", "post"> & {
  studentId: string;
  invoiceId: string;
  idempotencyKey?: string;
};

export const startPayment = ({ studentId, invoiceId, amount, idempotencyKey }: StartPaymentInput) =>
  api.post<PaymentOrder>(
    `${invoicePath(studentId, invoiceId)}/payment-orders`,
    amount === undefined ? {} : { amount },
    keyed(idempotencyKey)
  );

export const confirmPayment = ({
  idempotencyKey,
  ...body
}: ApiBody<"/me/payments/confirmations", "post"> & { idempotencyKey?: string }) =>
  api.post<ApiData<"/me/payments/confirmations", "post">>("/me/payments/confirmations", body, keyed(idempotencyKey));

export const downloadReceipt = (paymentId: string) =>
  api.download(`/me/payments/${segment(paymentId)}/receipt`, undefined, "receipt.pdf");
export const downloadRefundReceipt = (refundId: string) =>
  api.download(`/me/refunds/${segment(refundId)}/receipt`, undefined, "refund-receipt.pdf");

/* The smallest online payment, unless the balance is smaller (finance MIN_ONLINE_PAYMENT) */
export const MIN_ONLINE_PAYMENT = 100;

export const isPayable = (i: Invoice) => i.balance > 0 && (i.status === "ISSUED" || i.status === "PARTIALLY_PAID");

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  ISSUED: "Due",
  PARTIALLY_PAID: "Part paid",
  PAID: "Paid",
  CANCELLED: "Cancelled",
  CARRIED_FORWARD: "Moved to next year"
};
export const INVOICE_STATUS_TONES = {
  ISSUED: "warning",
  PARTIALLY_PAID: "info",
  PAID: "success",
  CANCELLED: "neutral",
  CARRIED_FORWARD: "neutral"
} as const;
/* What an invoice is for, when it is not a fee installment */
export const invoiceFor = (i: Invoice) =>
  i.kind === "OPENING_BALANCE" || i.kind === "ARREARS"
    ? "Previous dues"
    : i.kind === "AD_HOC"
      ? "Charges"
      : [i.installment?.name, i.structure?.name].filter(Boolean).join(" · ") || "—";
export const METHOD_LABELS: Record<string, string> = {
  CASH: "Cash",
  CHEQUE: "Cheque",
  UPI: "UPI",
  CARD: "Card",
  BANK_TRANSFER: "Bank transfer",
  ONLINE: "Online"
};
export const REFUND_STATUS_LABELS: Record<string, string> = {
  PENDING: "Being processed",
  PROCESSED: "Refunded",
  FAILED: "Failed"
};
export const REFUND_STATUS_TONES = { PENDING: "warning", PROCESSED: "success", FAILED: "danger" } as const;
export const CREDIT_LABELS: Record<string, string> = {
  OVERPAYMENT: "Paid more than due",
  APPLIED: "Used on an invoice",
  REFUNDED: "Paid back",
  REFUND_REVERSED: "Refund reversed"
};
