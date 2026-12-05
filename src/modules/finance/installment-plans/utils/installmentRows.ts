import { formatDate } from "@/common/utils/format";
import { sumAmounts } from "../../shared";
import type { Installment, InstallmentInput } from "../api/installmentPlans";

/* The installment grid's rows (InstallmentGrid) */

export type InstallmentRow = { key: string; name: string; dueDate: string; share: string };

let seq = 0;
export const newRow = (init: Partial<InstallmentRow> = {}): InstallmentRow => ({
  key: `r${++seq}`,
  name: "",
  dueDate: "",
  share: "",
  ...init
});

export const rowsFrom = (installments: Installment[]) =>
  installments.map(i => newRow({ name: i.name, dueDate: i.dueDate, share: String(i.sharePercent) }));

export const parseShare = (text: string) => {
  const t = text.trim();
  if (!t || !/^\d*(\.\d{0,2})?$/.test(t)) return null;
  return Number(t);
};

export const shareTotal = (rows: InstallmentRow[]) => sumAmounts(rows.map(r => parseShare(r.share)));

export const toInput = (rows: InstallmentRow[]): InstallmentInput[] =>
  rows.map(r => ({ name: r.name.trim(), dueDate: r.dueDate, sharePercent: parseShare(r.share) ?? 0 }));

/* The first rule the rows break (the server checks again and is the authority) */
export function gridProblem(
  rows: InstallmentRow[],
  year: { startDate: string; endDate: string; yearName: string } | null
): string | null {
  for (const [i, r] of rows.entries()) {
    if (!r.dueDate) continue;
    if (year && (r.dueDate < year.startDate || r.dueDate > year.endDate))
      return `${r.name || `Installment ${i + 1}`} is due outside ${year.yearName}`;
    const prev = rows[i - 1];
    if (prev?.dueDate && r.dueDate <= prev.dueDate)
      return `${r.name || `Installment ${i + 1}`} must be due after ${prev.name || `installment ${i}`} (${formatDate(prev.dueDate)})`;
  }
  const names = rows.map(r => r.name.trim().toLowerCase()).filter(Boolean);
  if (new Set(names).size !== names.length) return "Two installments have the same name";
  return null;
}
