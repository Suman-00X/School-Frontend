import { Plus, X } from "lucide-react";
import { Button, Checkbox, Field, Select } from "@/common/ui";
import type { SubjectCategory } from "../../api/resultPolicies";
import { nextRowKey, type SubjectRow } from "../../utils/policyForm";
import { CATEGORIES } from "./options";

/* Per-subject rules of a result policy: category, credits, always counts, own minimum */
export function SubjectRules({
  rows,
  options,
  disabled,
  error,
  onChange
}: {
  rows: SubjectRow[];
  options: { value: string; label: string; description?: string }[];
  disabled: boolean;
  error?: string;
  onChange: (rows: SubjectRow[]) => void;
}) {
  const set = (key: number, patch: Partial<SubjectRow>) =>
    onChange(rows.map(r => (r.key === key ? { ...r, ...patch } : r)));
  const used = rows.map(r => r.subjectId);
  return (
    <Field
      error={error}
      hint={
        rows.length ? undefined : "No subject rules: every subject counts, 1 credit each, with the policy's minimum."
      }
    >
      <div className="stack-sm">
        {rows.length > 0 && (
          <div className="rules">
            <div className="rules-head" aria-hidden>
              <span>Subject</span>
              <span>Counts as</span>
              <span>Credits</span>
              <span>Always counts</span>
              <span>Own min %</span>
              <span />
            </div>
            {rows.map((r, i) => (
              <div key={r.key} className="rules-row">
                <Select
                  aria-label={`Rule ${i + 1} subject`}
                  searchable
                  options={options.map(o => ({ ...o, disabled: o.value !== r.subjectId && used.includes(o.value) }))}
                  value={r.subjectId}
                  placeholder="Pick a subject"
                  disabled={disabled}
                  onChange={e => set(r.key, { subjectId: e.target.value })}
                />
                <Select
                  aria-label={`Rule ${i + 1} category`}
                  options={CATEGORIES}
                  value={r.category}
                  required
                  disabled={disabled}
                  onChange={e =>
                    set(r.key, {
                      category: e.target.value as SubjectCategory,
                      ...(e.target.value === "CO_SCHOLASTIC" ? { isMandatory: false } : {})
                    })
                  }
                />
                <input
                  className="input"
                  type="number"
                  min={0}
                  max={99}
                  step="any"
                  aria-label={`Rule ${i + 1} credits`}
                  value={r.credits}
                  disabled={disabled}
                  onChange={e => set(r.key, { credits: e.target.value })}
                />
                <Checkbox
                  aria-label={`Rule ${i + 1} always counts`}
                  checked={r.isMandatory}
                  disabled={disabled || r.category === "CO_SCHOLASTIC"}
                  onChange={e => set(r.key, { isMandatory: e.target.checked })}
                />
                <input
                  className="input"
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  placeholder="—"
                  aria-label={`Rule ${i + 1} own minimum`}
                  value={r.minPercent}
                  disabled={disabled}
                  onChange={e => set(r.key, { minPercent: e.target.value })}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<X />}
                  aria-label={`Remove rule ${i + 1}`}
                  disabled={disabled}
                  onClick={() => onChange(rows.filter(x => x.key !== r.key))}
                />
              </div>
            ))}
          </div>
        )}
        {!disabled && (
          <div>
            <Button
              size="sm"
              icon={<Plus />}
              disabled={rows.length >= 60}
              onClick={() =>
                onChange([
                  ...rows,
                  {
                    key: nextRowKey(),
                    subjectId: "",
                    category: "SCHOLASTIC",
                    credits: "1",
                    isMandatory: false,
                    minPercent: ""
                  }
                ])
              }
            >
              Add a subject rule
            </Button>
          </div>
        )}
      </div>
    </Field>
  );
}
