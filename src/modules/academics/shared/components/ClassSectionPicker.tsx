import { Select } from "@/common/ui";
import type { ClassSectionPick } from "../hooks/useClassSectionPick";
import "./setup.css";

/* The class dropdown with the class's sections as tabs beside it (for a filter bar) */
export function ClassSectionPicker({
  pick,
  onPick
}: {
  pick: ClassSectionPick;
  onPick: (classId: string, sectionId: string) => void;
}) {
  const { classes, classId, className, classSections, sectionId, isLoading } = pick;
  return (
    <>
      <Select
        label="Class"
        searchable
        value={classId}
        onChange={e => onPick(e.target.value, "")}
        options={classes.map(c => ({ value: c.id, label: c.name }))}
        placeholder={isLoading ? "Loading classes…" : "Pick a class"}
      />
      {classSections.length > 0 && (
        <div className="field section-tabs-field">
          <span className="field-label">Section</span>
          <div className="section-tabs" role="tablist" aria-label={`Sections of ${className}`}>
            {classSections.map(s => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={s.id === sectionId}
                className={`section-tab${s.id === sectionId ? " active" : ""}`}
                onClick={() => onPick(classId, s.id)}
              >
                {s.sectionName}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
