import { api } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* The school's finance settings (a singleton, created on first change; types generated from the
   API's OpenAPI document).
   refundApprovalLimit: accountants' refunds up to it need no administrator (0: every refund does).
   paymentBackdateDays: a counter payment may be dated this many days back (older: an
   administrator, with a reason). prorataRule: how transport and hostel bill a month used only in
   part (AUD-032). today / earliestPaymentDate: at the school, now, the latest and earliest date a
   counter payment may carry */
export type FinanceSettings = Schemas["FinanceSettings"];

export type ProrataRule = FinanceSettings["prorataRule"];

export type FinanceSettingsChanges = ApiBody<"/finance/settings", "patch">;

export const FINANCE_SETTINGS_PATH = "/finance/settings";

export const useFinanceSettings = () => useApiGet<FinanceSettings>(FINANCE_SETTINGS_PATH);
export const updateFinanceSettings = (body: FinanceSettingsChanges) =>
  api.patch<FinanceSettings>(FINANCE_SETTINGS_PATH, body);
