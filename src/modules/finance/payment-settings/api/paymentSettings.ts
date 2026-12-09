import { api } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* The school's own Razorpay keys (BYOK, D-20). The secrets are write-only: reads show them
   masked ("****f9Qa"), and they are replaced as a set. */
/* webhookUrl: where to point the webhook (payment.captured, refund.*); simulated: the mock gateway
   (development), no real money moves; mode, keyId and the rest only when configured */
export type PaymentSettings = Schemas["PaymentSettings"];

export type KeysInput = ApiBody<"/finance/payment-settings", "put">;

export const PAYMENT_SETTINGS_PATH = "/finance/payment-settings";

export const usePaymentSettings = (enabled: boolean) =>
  useApiGet<PaymentSettings>(PAYMENT_SETTINGS_PATH, undefined, { enabled });
export const saveKeys = (body: KeysInput) => api.put<PaymentSettings>(PAYMENT_SETTINGS_PATH, body);
export const removeKeys = () => api.delete<PaymentSettings>(PAYMENT_SETTINGS_PATH);
export const testConnection = () => api.post<PaymentSettings>(`${PAYMENT_SETTINGS_PATH}/connection-test`);

export const KEY_ID = /^rzp_(test|live)_[A-Za-z0-9]{6,40}$/;
