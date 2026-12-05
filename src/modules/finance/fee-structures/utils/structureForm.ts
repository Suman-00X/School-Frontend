import type { StructureKind } from "../api/feeStructures";

/* "" in the class picker: every class */
export const EVERY_CLASS = "";

export const FROZEN = "Invoices have been issued from this structure; its items can no longer change.";

export const KIND_LABELS: Record<StructureKind, string> = {
  CLASS: "Class fees",
  TRANSPORT: "Transport",
  HOSTEL: "Hostel"
};

export type PanelErrors = { items?: string; plans?: string; lateFee?: string };
