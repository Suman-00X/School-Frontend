import type { Section } from "../../classes/api/sections";

/* "Class 5-A": written as the server writes it (sectionLabel), on every screen and document (U25) */
export const sectionTitle = (s: Pick<Section, "sectionName"> & { class?: { className: string } | null }) =>
  `${s.class?.className ?? "Class"}-${s.sectionName}`;
