
/* Money across finance: JSON numbers with at most 2 decimals, in the school's currency (D-16) */

/* "5,000.00" (no currency sign), for compact cells and summaries */
export const formatAmount = (amount: number | string | null | undefined) => {
  if (amount === null || amount === undefined || amount === "") return "";
  const n = typeof amount === "string" ? Number(amount) : amount;
  return new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
};

/* A typed amount → number with at most 2 decimals, or null when empty or not a number */
export const parseAmount = (text: string): number | null => {
  const t = text.replace(/,/g, "").trim();
  if (!t || !/^\d*(\.\d*)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/* More than 2 decimals? (the API refuses them) */
export const hasTooManyDecimals = (text: string) => /\.\d{3,}$/.test(text.replace(/,/g, "").trim());

/* Sum without floating-point drift (in paise) */
export const sumAmounts = (values: (number | null | undefined)[]) =>
  values.reduce<number>((total, v) => total + Math.round((v ?? 0) * 100), 0) / 100;

/* Temporary re-export for pages not yet switched to "@/common/hooks" (remove with the last importer) */
export { useMoney } from "@/common/hooks";
