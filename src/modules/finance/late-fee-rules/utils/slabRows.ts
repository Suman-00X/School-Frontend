import { parseAmount } from "../../shared";
import type { ChargeType, RuleInput, Slab } from "../api/lateFeeRules";

/* The late fee slab grid's rows (SlabGrid) */

/* Each slab's start is the day after the previous one ends, so only "to day" is typed and the
   slabs can't have gaps or overlaps. An empty "to day" on the last slab means "and beyond". */
export type SlabRow = { key: string; toDay: string; chargeType: ChargeType; amount: string };

let seq = 0;
export const newSlab = (init: Partial<SlabRow> = {}): SlabRow => ({
  key: `s${++seq}`,
  toDay: "",
  chargeType: "FIXED",
  amount: "",
  ...init
});
export const slabsFrom = (slabs: Slab[]) =>
  slabs.map(s =>
    newSlab({ toDay: s.toDay === null ? "" : String(s.toDay), chargeType: s.chargeType, amount: String(s.amount) })
  );

const int = (t: string) => (/^\d+$/.test(t.trim()) ? Number(t.trim()) : null);

/* fromDay of each row: 1, then the day after the previous row's toDay */
export const fromDays = (rows: SlabRow[]) => {
  const out: (number | null)[] = [];
  rows.forEach((_, i) => {
    if (i === 0) out.push(1);
    else {
      const prevTo = int(rows[i - 1].toDay);
      out.push(prevTo === null ? null : prevTo + 1);
    }
  });
  return out;
};

export const slabsInput = (rows: SlabRow[]): RuleInput["slabs"] => {
  const from = fromDays(rows);
  return rows.map((r, i) => {
    const toDay = int(r.toDay);
    return {
      fromDay: from[i] ?? 0,
      ...(toDay !== null ? { toDay } : {}),
      chargeType: r.chargeType,
      amount: parseAmount(r.amount) ?? 0
    };
  });
};

/* Row errors before sending ("slabs.0.toDay" keys, as the server names them) */
export function slabErrors(rows: SlabRow[]) {
  const from = fromDays(rows);
  const e: Record<string, string> = {};
  rows.forEach((r, i) => {
    const last = i === rows.length - 1;
    const to = int(r.toDay);
    if (!r.toDay.trim()) {
      if (!last) e[`slabs.${i}.toDay`] = "Only the last slab can be open";
    } else if (to === null || to < 1) e[`slabs.${i}.toDay`] = "A whole number of days";
    else if (from[i] !== null && to < from[i]!) e[`slabs.${i}.toDay`] = `At least ${from[i]}`;
    const amount = parseAmount(r.amount);
    if (amount === null || amount <= 0) e[`slabs.${i}.amount`] = "More than 0";
  });
  return e;
}
