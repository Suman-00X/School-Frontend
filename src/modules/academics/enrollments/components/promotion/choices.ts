import type { PromotionAction } from "../../api/enrollments";

/* What happens to one student: promoted (to the default or another section), repeats or leaves */
export type Choice = { action: PromotionAction; toSectionId: string };

export const DEFAULT_CHOICE: Choice = { action: "PROMOTE", toSectionId: "" };
