import { api } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";

/* The school's finance settings (a singleton, created on first change) */
export type FinanceSettings = {
  /* Accountants' refunds up to this amount need no administrator. 0: every refund needs one */
  refundApprovalLimit: number;
  /* A counter payment may be dated up to this many days back (older: an administrator, with a reason) */
  paymentBackdateDays: number;
  /* Transport and hostel billing (AUD-032): how a month used only in part is charged */
  prorataRule: ProrataRule;
  /* At the school, now: the latest and the earliest date a counter payment may carry */
  today: string;
  earliestPaymentDate: string;
  updatedBy: string | null;
  updatedByName: string | null;
  updatedAt: string | null;
};

export type ProrataRule = "FULL_MONTH" | "HALF_MONTH" | "DAILY" | "NO_CHARGE";

export type FinanceSettingsChanges = ApiBody<"/finance/settings", "patch">;

export const FINANCE_SETTINGS_PATH = "/finance/settings";

export const useFinanceSettings = () => useApiGet<FinanceSettings>(FINANCE_SETTINGS_PATH);
export const updateFinanceSettings = (body: FinanceSettingsChanges) =>
  api.patch<FinanceSettings>(FINANCE_SETTINGS_PATH, body);
