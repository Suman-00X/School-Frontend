import { useApiGet } from "@/common/hooks";
import { useAuth } from "@/common/auth";

/* GET /finance/settings (FI-06 owns the page; refunds read the approval limit, the counter the dates a payment may carry) */
export type FinanceSettings = {
  refundApprovalLimit: number;
  paymentBackdateDays: number;
  today: string;
  earliestPaymentDate: string;
  updatedBy: string | null;
  updatedAt: string | null;
};

const useSettings = () => {
  const { can } = useAuth();
  return useApiGet<FinanceSettings>("/finance/settings", undefined, { enabled: can("finance.settings.read") });
};

export function useRefundApprovalLimit() {
  return useSettings().data?.refundApprovalLimit;
}

/* The dates a counter payment may carry, at the school: { today, earliest, days } (undefined while loading) */
export function usePaymentDateWindow() {
  const s = useSettings().data;
  return s ? { today: s.today, earliest: s.earliestPaymentDate, days: s.paymentBackdateDays } : undefined;
}

/* What happens when this person asks for a refund: an administrator's runs at once; an
   accountant's waits for approval unless it is within the school's limit (D-63) */
export function useRefundOutcome() {
  const { can } = useAuth();
  const limit = useRefundApprovalLimit();
  const approves = can("finance.payments.approveRefund");
  return (amount: number | null, format: (n: number) => string) => {
    if (approves) return "You approve it as you save it: the money is paid back now and a refund number is given.";
    if (limit === undefined)
      return "Above the school's approval limit, the refund waits for an administrator's approval.";
    if (limit <= 0) return "An administrator must approve it before any money is paid back.";
    if (amount !== null && amount > limit)
      return `Above the approval limit of ${format(limit)}, so it waits for an administrator's approval.`;
    return `Up to ${format(limit)} (counting earlier refunds of the same payment) is paid back at once; above that, an administrator approves it.`;
  };
}
