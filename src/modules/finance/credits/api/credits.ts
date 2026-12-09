import { api, segment } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";
import type { CreditEntryType } from "../../shared/api/records";
import type { Refund } from "../../payments/api/refunds";

/* Types generated from the API's OpenAPI document (npm run api:types) */
export type CreditEntry = Schemas["StudentCreditEntry"];

/* GET /finance/students/:studentId/credits */
export type StudentCredit = Schemas["StudentCredit"];

export const creditsPath = (studentId: string) => `/finance/students/${segment(studentId)}/credits`;

export const useStudentCredit = (studentId: string | null, enabled = true) =>
  useApiGet<StudentCredit>(studentId ? creditsPath(studentId) : null, undefined, { enabled });

export type CreditApplicationResult = Schemas["CreditApplied"];

/* amount left out: as much as the credit and the invoice balance allow */
export const applyCredit = ({
  invoiceId,
  amount
}: ApiBody<"/finance/invoices/{invoiceId}/credit-application", "post"> & { invoiceId: string }) =>
  api.post<CreditApplicationResult>(
    `/finance/invoices/${segment(invoiceId)}/credit-application`,
    amount ? { amount } : {}
  );

export type CreditRefundInput = ApiBody<"/finance/students/{studentId}/credit-refunds", "post"> & {
  studentId: string;
  /* One per submission (sent as the Idempotency-Key header): a retry returns the first refund */
  idempotencyKey?: string;
};
export const refundCredit = ({ studentId, idempotencyKey, ...body }: CreditRefundInput) =>
  api.post<Refund>(
    `/finance/students/${segment(studentId)}/credit-refunds`,
    body,
    idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : undefined
  );

export const CREDIT_ENTRY_LABELS: Record<CreditEntryType, string> = {
  OVERPAYMENT: "Kept from an overpayment",
  APPLIED: "Used on an invoice",
  REFUNDED: "Paid back",
  REFUND_REVERSED: "Put back (refund failed)"
};
