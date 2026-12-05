import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { Badge, Select } from "@/common/ui";

/* The header's academic year (in the drawer on a narrow screen) */
export function YearSwitcher() {
  const { canSwitch, years, selected, select, readOnly } = useAcademicYear();
  if (!canSwitch || years.length === 0) return null;
  return (
    <div className="year-switch">
      <Select
        className="select-sm"
        aria-label="Academic year"
        value={selected?.id ?? ""}
        options={years.map(y => ({
          value: y.id,
          label: y.yearName + (y.isCurrent ? " (current)" : y.archivedAt ? " (archived)" : "")
        }))}
        onChange={e => {
          const y = years.find(x => x.id === e.target.value);
          select(y && !y.isCurrent ? y.id : null);
        }}
      />
      {/* Always rendered so switching years never moves the header */}
      <span className="year-flag" aria-live="polite">
        {readOnly && <Badge tone="warning">Read-only</Badge>}
      </span>
    </div>
  );
}
