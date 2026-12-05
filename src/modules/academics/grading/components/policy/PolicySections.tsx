import { Field, RadioGroup, Select, Switch, TextInput, Textarea } from "@/common/ui";
import { GRADING_MODES } from "../../api/resultPolicies";
import type { PolicyForm } from "../../hooks/usePolicyForm";
import type { PolicyValues } from "../../utils/policyForm";
import { RANKING, ROUNDING, SCOPES, TREATMENTS } from "./options";

type Option = { value: string; label: string; description?: string };

/* A yes/no rule of the policy, with its hint */
function RuleSwitch({
  form,
  k,
  label,
  hint
}: {
  form: PolicyForm;
  k: keyof PolicyValues & string;
  label: string;
  hint: string;
}) {
  return (
    <Field hint={hint}>
      <Switch
        label={label}
        checked={form.values[k] as boolean}
        disabled={form.disabled}
        onChange={v => form.set(k, v as never)}
      />
    </Field>
  );
}

/* Name, default flag, grading mode and the scales */
export function GradingSection({
  form,
  scaleOptions,
  defaultLocked
}: {
  form: PolicyForm;
  scaleOptions: Option[];
  defaultLocked: boolean;
}) {
  const { values, disabled, set, text } = form;
  return (
    <div className="stack">
      <div className="form-grid">
        <TextInput label="Name" required maxLength={100} placeholder="CBSE middle school" {...text("name")} />
        <Field label="School default" hint="Applies wherever no more specific policy is assigned">
          <Switch
            label={values.isDefault ? "School default" : "Not the default"}
            checked={values.isDefault}
            disabled={disabled || defaultLocked}
            onChange={v => set("isDefault", v)}
          />
        </Field>
      </div>
      <Textarea label="Description" rows={2} maxLength={1000} {...text("description")} />
      <Field label="Results show">
        <RadioGroup
          aria-label="Grading mode"
          options={GRADING_MODES}
          value={values.gradingMode}
          disabled={disabled}
          onChange={v => set("gradingMode", v)}
        />
      </Field>
      <div className="form-grid">
        <Select
          label="Grade scale"
          options={scaleOptions}
          placeholder="The school's default scale"
          hint="For grades and grade points"
          {...text("gradeScaleId")}
        />
        <Select
          label="Co-scholastic scale"
          options={scaleOptions}
          placeholder="None"
          hint="For art, sports, conduct"
          {...text("coScholasticScaleId")}
        />
        {values.gradingMode === "GPA" && (
          <TextInput
            label="GPA out of"
            type="number"
            min={1}
            max={10}
            step="any"
            required
            placeholder="10"
            hint="The highest grade point, e.g. 4, 5 or 10"
            {...text("gpaScale")}
          />
        )}
      </div>
    </div>
  );
}

export function PassRulesSection({ form }: { form: PolicyForm }) {
  const { text } = form;
  return (
    <div className="stack">
      <RuleSwitch
        form={form}
        k="usePaperPassMarks"
        label="Use each paper's pass marks"
        hint="The pass marks set on the exam paper"
      />
      <RuleSwitch
        form={form}
        k="requireComponentPass"
        label="Pass each part separately"
        hint="Theory and practical (and other parts) each need their pass marks"
      />
      <RuleSwitch
        form={form}
        k="requirePassingGrade"
        label="A failing grade fails the subject"
        hint="Grades the scale marks as not passing"
      />
      <div className="form-grid">
        <TextInput
          label="Minimum % in each subject"
          type="number"
          min={0}
          max={100}
          step="any"
          placeholder="None"
          hint="Empty: no minimum"
          {...text("subjectMinPercent")}
        />
        <TextInput
          label="Minimum % overall"
          type="number"
          min={0}
          max={100}
          step="any"
          placeholder="None"
          hint="Of the total of counted subjects"
          {...text("overallMinPercent")}
        />
      </div>
    </div>
  );
}

export function GraceSection({ form }: { form: PolicyForm }) {
  const { text } = form;
  return (
    <div className="stack">
      <TextInput
        label="Subjects a student may fail and sit again"
        type="number"
        min={0}
        max={20}
        hint="Failing this many or fewer gives a compartment result; 0: no compartment"
        fieldClassName="field-narrow"
        {...text("maxCompartmentSubjects")}
      />
      <div className="form-grid">
        <TextInput
          label="Grace marks per subject"
          type="number"
          min={0}
          max={100}
          step="any"
          hint="The most added to one subject to pass it"
          {...text("graceMaxPerSubject")}
        />
        <TextInput
          label="Grace marks in total"
          type="number"
          min={0}
          max={100}
          step="any"
          hint="The most added across all subjects"
          {...text("graceMaxTotal")}
        />
      </div>
      <RuleSwitch
        form={form}
        k="graceCountsInTotal"
        label="Grace counts in the total"
        hint="Off: the total and percentage use the marks before grace"
      />
    </div>
  );
}

export function AbsencesSection({ form }: { form: PolicyForm }) {
  const { values, disabled, set, text } = form;
  return (
    <div className="stack">
      <TextInput
        label="Count only the best subjects"
        type="number"
        min={1}
        max={30}
        placeholder="All"
        hint="E.g. 5: the best five count; mandatory subjects always do. Empty: all subjects"
        fieldClassName="field-narrow"
        {...text("bestOfSubjects")}
      />
      <Field label="Absent from a paper">
        <RadioGroup
          aria-label="Absent"
          options={TREATMENTS}
          value={values.absentTreatment}
          disabled={disabled}
          onChange={v => set("absentTreatment", v)}
        />
      </Field>
      <Field label="Absent on medical grounds">
        <RadioGroup
          aria-label="Medical"
          options={TREATMENTS}
          value={values.medicalTreatment}
          disabled={disabled}
          onChange={v => set("medicalTreatment", v)}
        />
      </Field>
      <Field label="Exempted from a paper">
        <RadioGroup
          aria-label="Exempt"
          options={TREATMENTS}
          value={values.exemptTreatment}
          disabled={disabled}
          onChange={v => set("exemptTreatment", v)}
        />
      </Field>
    </div>
  );
}

export function RankingSection({ form }: { form: PolicyForm }) {
  const { values, errors, disabled, set, text } = form;
  return (
    <div className="stack">
      {values.gradingMode === "PASS_FAIL" ? (
        <p className="muted" style={{ margin: 0 }}>
          Pass / fail results are not ranked.
        </p>
      ) : (
        <>
          <Field label="Ranks" error={errors.rankingMethod}>
            <RadioGroup
              aria-label="Ranking"
              options={RANKING}
              value={values.rankingMethod}
              disabled={disabled}
              onChange={v => set("rankingMethod", v)}
            />
          </Field>
          {values.rankingMethod !== "NONE" && (
            <>
              <Field label="Ranked within">
                <RadioGroup
                  aria-label="Rank scope"
                  options={SCOPES}
                  value={values.rankScope}
                  disabled={disabled}
                  onChange={v => set("rankScope", v)}
                />
              </Field>
              <RuleSwitch
                form={form}
                k="rankFailedStudents"
                label="Rank students who failed"
                hint="Off: only students who passed get a rank"
              />
              <RuleSwitch
                form={form}
                k="showRankToStudents"
                label="Show ranks to students and parents"
                hint="Off: staff still see them; the report card leaves them out"
              />
            </>
          )}
        </>
      )}
      <div className="form-grid">
        <TextInput label="Decimals in percentages" type="number" min={0} max={4} {...text("percentageDecimals")} />
        {values.gradingMode === "GPA" && (
          <TextInput label="Decimals in GPA" type="number" min={0} max={4} {...text("gpaDecimals")} />
        )}
        <Select label="Rounding" required options={ROUNDING} {...text("roundingMode")} />
      </div>
    </div>
  );
}
