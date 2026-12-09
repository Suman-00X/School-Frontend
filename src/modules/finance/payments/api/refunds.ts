import { api, type Query, segment } from "@/common/api";
import { useApiGet, useApiList } from "@/common/hooks";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";

export const REFUNDS_PATH = "/finance/refunds";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /finance/refunds rows, GET /finance/refunds/:refundId and every refund write */
export type Refund = Schemas["PaymentRefund"];

export type RefundFilters = ApiQuery<"/finance/refunds">;

export const useRefunds = (filters: RefundFilters, opts: { enabled?: boolean } = {}) =>
  useApiList<Refund>(REFUNDS_PATH, filters as Query, opts);

export const useRefund = (refundId: string | null) =>
  useApiGet<Refund>(refundId ? `${REFUNDS_PATH}/${segment(refundId)}` : null);

export const approveRefund = (refundId: string) => api.post<Refund>(`${REFUNDS_PATH}/${segment(refundId)}/approval`);

export const rejectRefund = ({
  refundId,
  ...body
}: { refundId: string } & ApiBody<"/finance/refunds/{refundId}/rejection", "post">) =>
  api.post<Refund>(`${REFUNDS_PATH}/${segment(refundId)}/rejection`, body);

/* Processed refunds, and pending ones (printed as pending) */
export const hasRefundReceipt = (r: Pick<Refund, "status">) => r.status === "PROCESSED" || r.status === "PENDING";

export const downloadRefundReceipt = (r: Pick<Refund, "id" | "refundNumber">) =>
  api.download(`${REFUNDS_PATH}/${segment(r.id)}/receipt`, undefined, `${r.refundNumber ?? "refund"}.pdf`);
