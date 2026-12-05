import type { Section } from "../../classes/api/sections";

/* "Class 5 – A" */
export const sectionTitle = (s: Pick<Section, "sectionName"> & { class?: { className: string } | null }) =>
  `${s.class?.className ?? "Class"} – ${s.sectionName}`;
