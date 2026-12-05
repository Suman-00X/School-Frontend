import { useAcademicYear } from "@/common/academic-year/useAcademicYear";

/* Years a student can be promoted into: any other year that isn't archived, later ones first */
export function useTargetYears() {
  const { years, selected } = useAcademicYear();
  const options = years
    .filter(y => y.id !== selected?.id && !y.archivedAt)
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .map(y => ({
      value: y.id,
      label: y.yearName,
      description: y.isCurrent ? "Current year" : y.startDate > (selected?.startDate ?? "") ? "Next" : "Earlier"
    }));
  /* The year right after the selected one, if there is one */
  const next = years
    .filter(y => !y.archivedAt && y.startDate > (selected?.endDate ?? ""))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  return { options, defaultId: next?.id ?? "" };
}
