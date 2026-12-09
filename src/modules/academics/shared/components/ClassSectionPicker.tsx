import { Select } from "@/common/ui";
import { onTablistKeyDown, tabIndexOf } from "@/common/ui/focus";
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
  /* The tab Tab lands on: the picked section, else the first (arrow keys move on from there) */
  const tabStop = classSections.some(s => s.id === sectionId) ? sectionId : classSections[0]?.id;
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
          <div
            className="section-tabs"
            role="tablist"
            aria-label={`Sections of ${className}`}
            onKeyDown={onTablistKeyDown}
          >
            {classSections.map(s => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={s.id === sectionId}
                tabIndex={tabIndexOf(s.id === tabStop)}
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
