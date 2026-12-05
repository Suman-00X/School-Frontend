import type { AbsenceTreatment, RankingMethod, RankScope } from "../../api/resultPolicies";

export const TREATMENTS: { value: AbsenceTreatment; label: string; description: string }[] = [
  { value: "ZERO_FAIL", label: "Counts as zero", description: "The paper scores 0 and the subject fails" },
  { value: "EXCLUDE", label: "Left out", description: "The paper doesn't count either way" }
];

export const RANKING: { value: RankingMethod; label: string; description: string }[] = [
  { value: "COMPETITION", label: "Standard", description: "Ties share a rank, the next is skipped: 1, 2, 2, 4" },
  { value: "DENSE", label: "Dense", description: "Ties share a rank, none skipped: 1, 2, 2, 3" },
  { value: "NONE", label: "No ranks", description: "Results show no rank" }
];

export const SCOPES: { value: RankScope; label: string; description: string }[] = [
  { value: "SECTION", label: "Section", description: "Ranked within each section" },
  { value: "CLASS", label: "Class", description: "Across all sections of the class" },
  { value: "BOTH", label: "Both", description: "A section rank and a class rank" }
];

export const ROUNDING = [
  { value: "HALF_UP", label: "Half up", description: "72.345 → 72.35" },
  { value: "HALF_EVEN", label: "Half to even", description: "72.345 → 72.34 (banker's rounding)" },
  { value: "UP", label: "Always up", description: "72.341 → 72.35" },
  { value: "DOWN", label: "Always down", description: "72.349 → 72.34" }
];

export const CATEGORIES = [
  { value: "SCHOLASTIC", label: "Scholastic" },
  { value: "CO_SCHOLASTIC", label: "Co-scholastic" }
];
