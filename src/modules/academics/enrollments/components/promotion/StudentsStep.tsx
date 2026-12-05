import { Card, DataTable, Select, type Option } from "@/common/ui";
import { studentLabel, type Enrollment, type PromotionAction } from "../../api/enrollments";
import type { Choice } from "./choices";

const ACTIONS: { value: PromotionAction; label: string }[] = [
  { value: "PROMOTE", label: "Promote" },
  { value: "REPEAT", label: "Repeat" },
  { value: "LEAVE", label: "Leaves" }
];

/* Step 2: every active student, promoted unless changed; repeating needs a section of the new year */
export function StudentsStep({
  title,
  students,
  loading,
  sectionOptions,
  defaultSection,
  choiceOf,
  onChange
}: {
  title: string;
  students: Enrollment[];
  loading: boolean;
  sectionOptions: Option[];
  /* The target section's title, when one is picked */
  defaultSection: string | null;
  choiceOf: (e: Enrollment) => Choice;
  onChange: (studentId: string, patch: Partial<Choice>) => void;
}) {
  return (
    <Card
      flush
      title={title}
      subtitle="Everyone is promoted unless you change it. Repeating needs a section of the new year."
    >
      <DataTable
        rows={students}
        rowKey={e => e.studentId}
        loading={loading}
        columns={[
          { key: "roll", header: "Roll", width: 90, render: e => <span className="mono">{e.rollNumber ?? "—"}</span> },
          { key: "name", header: "Student", render: e => <span style={{ fontWeight: 550 }}>{studentLabel(e)}</span> },
          {
            key: "action",
            header: "Action",
            render: e => (
              <div className="segmented" role="radiogroup" aria-label={`Action for ${studentLabel(e)}`}>
                {ACTIONS.map(a => (
                  <button
                    key={a.value}
                    type="button"
                    role="radio"
                    aria-checked={choiceOf(e).action === a.value}
                    className={`segmented-item${choiceOf(e).action === a.value ? " is-on" : ""}${a.value === "LEAVE" ? " is-leave" : ""}`}
                    onClick={() => onChange(e.studentId, { action: a.value })}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )
          },
          {
            key: "section",
            header: "Into section",
            render: e => {
              const c = choiceOf(e);
              if (c.action === "LEAVE") return <span className="muted">No new enrollment</span>;
              return (
                <Select
                  aria-label={`Section for ${studentLabel(e)}`}
                  className="select-sm"
                  searchable
                  options={sectionOptions}
                  value={c.toSectionId}
                  placeholder={
                    c.action === "REPEAT"
                      ? "Pick a section"
                      : defaultSection
                        ? `${defaultSection} (default)`
                        : "Default"
                  }
                  required={c.action === "REPEAT"}
                  onChange={ev => onChange(e.studentId, { toSectionId: ev.target.value })}
                />
              );
            }
          }
        ]}
      />
    </Card>
  );
}
