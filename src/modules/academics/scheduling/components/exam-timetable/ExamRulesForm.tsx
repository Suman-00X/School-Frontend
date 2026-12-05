import { History, Plus, X } from "lucide-react";
import { Button, Checkbox, Field, MultiSelect, RadioGroup, Select, TextInput, type Option } from "@/common/ui";
import { formatDate, plural } from "@/common/utils/format";
import type { Exam } from "../../../exams/api/exams";
import type { ExamAlign, ExamRun, ExamSpread } from "../../api/scheduling";
import type { ExamRules } from "../../hooks/useExamRules";
import { sittingRow, valuesFor } from "../../utils/examTimetable";
import { AgentBadge, RunStatusBadge } from "../RunBits";

const ALIGN_OPTIONS: { value: ExamAlign; label: string; description: string }[] = [
  {
    value: "CLASS",
    label: "By class",
    description: "Every section of a class sits a subject together: one question paper"
  },
  { value: "SCHOOL", label: "Whole school", description: "Every section sits a subject at the same time" },
  { value: "NONE", label: "Each section on its own", description: "Sections' papers are placed independently" }
];

const SPREAD_OPTIONS: { value: ExamSpread; label: string; description: string }[] = [
  { value: "EVEN", label: "Spread out", description: "Each section's papers over the whole window" },
  { value: "COMPACT", label: "Finish early", description: "As few days as possible from the start" }
];

const SITTING_NAMES: Option[] = ["Morning", "Midday", "Afternoon", "Evening"].map(n => ({ value: n, label: n }));
const GAP_OPTIONS: Option[] = [0, 1, 2, 3, 4, 5].map(n => ({
  value: String(n),
  label: n === 0 ? "None" : `${n} school day${n === 1 ? "" : "s"}`,
  description: n === 0 ? "Papers on back-to-back days" : undefined
}));

/* The last draft, to reuse its rules or open it */
function LastDraft({ last, onUseRules, onOpen }: { last: ExamRun; onUseRules: () => void; onOpen: () => void }) {
  return (
    <div className="sch-last">
      <span className="row" style={{ gap: 6, minWidth: 0 }}>
        <RunStatusBadge run={last} />
        <AgentBadge run={last} />
        <span className="small sch-run-summary" title={last.summary}>
          Last draft: {last.summary}
        </span>
      </span>
      <span className="row" style={{ gap: 4, flexShrink: 0 }}>
        <Button size="sm" variant="ghost" icon={<History />} onClick={onUseRules}>
          Use its rules
        </Button>
        {last.status === "DRAFT" && (
          <Button size="sm" onClick={onOpen}>
            Open
          </Button>
        )}
      </span>
    </div>
  );
}

/* The sittings of a day, in order */
function Sittings({ rules }: { rules: ExamRules }) {
  const { values, errors, set, setSitting, removeSitting } = rules;
  const sittingCount = values.sessions.length;
  return (
    <Field label="Sittings a day" hint="In order; a paper lasts its whole sitting">
      <div className="stack-sm">
        {values.sessions.map(s => (
          <div key={s.key} className="sch-sitting">
            <Select
              aria-label="Sitting name"
              creatable
              value={s.name}
              onChange={e => setSitting(s.key, { name: e.target.value })}
              options={SITTING_NAMES}
              placeholder="Name"
              required
              error={errors[`sessions.${s.key}.name`]}
            />
            <TextInput
              aria-label="Starts at"
              type="time"
              value={s.startTime}
              onChange={e => setSitting(s.key, { startTime: e.target.value })}
              error={errors[`sessions.${s.key}.startTime`]}
            />
            <TextInput
              aria-label="Ends at"
              type="time"
              value={s.endTime}
              onChange={e => setSitting(s.key, { endTime: e.target.value })}
              error={errors[`sessions.${s.key}.endTime`]}
            />
            <Button
              variant="ghost"
              size="sm"
              icon={<X />}
              className="sch-row-remove"
              aria-label={`Remove ${s.name || "this sitting"}`}
              title="Remove sitting"
              disabled={sittingCount === 1}
              onClick={() => removeSitting(s.key)}
            />
          </div>
        ))}
        {sittingCount < 3 && (
          <div>
            <Button
              size="sm"
              variant="ghost"
              icon={<Plus />}
              onClick={() =>
                set("sessions", [
                  ...values.sessions,
                  sittingRow({ name: sittingCount === 1 ? "Afternoon" : "", startTime: "", endTime: "" })
                ])
              }
            >
              Add a sitting
            </Button>
          </div>
        )}
      </div>
    </Field>
  );
}

/* The generator's rules: window, sittings, papers a day, gaps, who sits together */
export function ExamRulesForm({
  exam,
  rules,
  last,
  subjectOptions,
  scheduled,
  onOpenRun
}: {
  exam: Exam;
  rules: ExamRules;
  last: ExamRun | undefined;
  subjectOptions: Option[];
  scheduled: number;
  onOpenRun: (runId: string) => void;
}) {
  const { values, errors, set, setValues } = rules;
  const sittingCount = values.sessions.length;
  return (
    <form className="stack" onSubmit={e => e.preventDefault()} noValidate>
      {last && (
        <LastDraft
          last={last}
          onUseRules={() => setValues(valuesFor(exam, last.request))}
          onOpen={() => onOpenRun(last.id)}
        />
      )}
      <div className="form-grid">
        <TextInput
          label="First day"
          type="date"
          required
          value={values.startDate}
          onChange={e => set("startDate", e.target.value)}
          error={errors.startDate}
          hint={exam.startDate ? `The exam starts ${formatDate(exam.startDate)}` : "The exam has no dates yet"}
        />
        <TextInput
          label="Last day"
          type="date"
          required
          min={values.startDate || undefined}
          value={values.endDate}
          onChange={e => set("endDate", e.target.value)}
          error={errors.endDate}
          hint="Holidays and weekly off days are skipped"
        />
      </div>

      <Sittings rules={rules} />

      <div className="form-grid">
        <Select
          label="Most papers a day"
          required
          value={values.maxPapersPerDay}
          onChange={e => set("maxPapersPerDay", e.target.value)}
          options={Array.from({ length: sittingCount }, (_, i) => ({
            value: String(i + 1),
            label: plural(i + 1, "paper")
          }))}
          hint="For each section; at most one a sitting"
        />
        <Select
          label="Free days between papers"
          required
          value={values.minGapDays}
          onChange={e => set("minGapDays", e.target.value)}
          options={GAP_OPTIONS}
          hint="For each section"
        />
      </div>

      <Field label="Who sits a subject together">
        <RadioGroup
          aria-label="Who sits a subject together"
          options={ALIGN_OPTIONS}
          value={values.align}
          onChange={v => set("align", v)}
        />
      </Field>
      <Field label="Over the window">
        <RadioGroup
          aria-label="Over the window"
          options={SPREAD_OPTIONS}
          value={values.spread}
          onChange={v => set("spread", v)}
        />
      </Field>

      <MultiSelect
        label="A free day before"
        value={values.restDayBefore}
        onChange={next => set("restDayBefore", next)}
        options={subjectOptions}
        placeholder="No subject"
        noun="subjects"
        hint="Subjects that should have a free school day before them, when possible"
      />
      <Checkbox
        label={
          scheduled
            ? `Keep the ${plural(scheduled, "paper")} that already have a date and time`
            : "Keep papers that already have a date and time (none yet)"
        }
        checked={values.keepScheduled}
        disabled={!scheduled}
        onChange={e => set("keepScheduled", e.target.checked)}
      />
    </form>
  );
}
