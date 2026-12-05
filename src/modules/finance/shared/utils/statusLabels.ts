import type { Tone } from "@/common/ui";

/* Words for finance statuses and invoice kinds (FinanceStatus badges, filters) */

/* What an invoice is (AUD-031/032): a fee structure's installment, charges, or dues brought in */
export const INVOICE_KIND_LABELS: Record<string, string> = {
  STRUCTURE: "Fee installment",
  AD_HOC: "Charges",
  OPENING_BALANCE: "Opening balance",
  ARREARS: "Previous dues"
};

export const REFUND: Record<string, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Waiting for approval", tone: "warning" },
  /* Approved; the gateway's answer is awaited (recorded once it comes) */
  SUBMITTING: { label: "Sent to the gateway", tone: "info" },
  PENDING: { label: "Being paid out", tone: "info" },
  PROCESSED: { label: "Refunded", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  REJECTED: { label: "Rejected", tone: "neutral" }
};

export const refundStatusLabel = (status: string) => REFUND[status]?.label ?? status;
