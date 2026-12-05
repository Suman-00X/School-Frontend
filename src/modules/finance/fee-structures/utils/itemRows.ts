import { parseAmount, sumAmounts } from "../../shared";
import type { StructureItem } from "../api/feeStructures";

/* The fee structure items grid's rows (ItemsGrid) */

export type ItemRow = { key: string; feeHeadId: string; amount: string };

let seq = 0;
export const newItem = (init: Partial<ItemRow> = {}): ItemRow => ({
  key: `i${++seq}`,
  feeHeadId: "",
  amount: "",
  ...init
});
export const itemsFrom = (items: StructureItem[]) =>
  items.map(i => newItem({ feeHeadId: i.feeHeadId, amount: String(i.amount) }));
export const itemsTotal = (rows: ItemRow[]) => sumAmounts(rows.map(r => parseAmount(r.amount)));
export const itemsInput = (rows: ItemRow[]) =>
  rows.map(r => ({ feeHeadId: r.feeHeadId, amount: parseAmount(r.amount) ?? 0 }));
