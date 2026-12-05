import { useEffect, useEffectEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { isApiError } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useApiMutation, useForm } from "@/common/hooks";
import { Button, Drawer, Field, RadioGroup, Select, TextInput, Textarea, useToast } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import {
  createExam,
  EXAMS_PATH,
  updateExam,
  type Exam,
  type ExamInput,
  type ExamPatch,
  type ExamType
} from "../api/exams";
import { useGradeScales } from "../api/grading";

type Values = {
  examName: string;
  examType: ExamType | "";
  startDate: string;
  endDate: string;
  gradeScaleId: string;
  description: string;
};

const EMPTY: Values = {
  examName: "",
  examType: "INTERNAL",
  startDate: "",
  endDate: "",
  gradeScaleId: "",
  description: ""
};

const toValues = (e: Exam): Values => ({
  examName: e.examName,
  examType: e.examType ?? "",
  startDate: e.startDate ?? "",
  endDate: e.endDate ?? "",
  gradeScaleId: e.gradeScaleId ?? "",
  description: e.description ?? ""
});

const TYPE_OPTIONS = [
  {
    value: "INTERNAL" as const,
    label: "Internal",
    description: "Unit tests, mid-term, half-yearly"
  },
  {
    value: "FINAL" as const,
    label: "Final",
    description: "The year-end exam; its result decides promotion"
  }
];
/* Editing: the type can also be taken away */
const EDIT_TYPE_OPTIONS = [
  ...TYPE_OPTIONS,
  { value: "" as const, label: "No type", description: "Neither internal nor final" }
];

/* AC-13: create an exam in the header's year, or edit one. Emptying the type, a date or the
   grade scale clears it. */
export function ExamDrawer({ open, exam, onClose }: { open: boolean; exam: Exam | null; onClose: () => void }) {
  const toast = useToast();
  const navigate = useNavigate();
  const form = useForm<Values>(EMPTY);
  const { scales, isLoading: scalesLoading } = useGradeScales(open);
  const create = useApiMutation(createExam, { invalidate: [EXAMS_PATH] });
  const update = useApiMutation(updateExam, { invalidate: [EXAMS_PATH] });
  const { values, errors } = form;
  /* The exam's academic year: its dates stay inside it */
  const { selected, years } = useAcademicYear();
  const inYear = exam ? (years.find(y => y.id === exam.academicYearId) ?? null) : selected;

  /* Filled when the drawer opens or shows another exam */
  const fill = useEffectEvent(() => {
    form.reset(exam ? toValues(exam) : EMPTY);
  });
  useEffect(() => {
    if (open) fill();
  }, [open, exam?.id]);

  const before = exam ? toValues(exam) : null;
  /* An emptied field is cleared (null) */
  const changes: ExamPatch = {};
  if (before) {
    if (values.examName.trim() !== before.examName) changes.examName = values.examName.trim();
    if (values.examType !== before.examType) changes.examType = values.examType || null;
    if (values.startDate !== before.startDate) changes.startDate = values.startDate || null;
    if (values.endDate !== before.endDate) changes.endDate = values.endDate || null;
    if (values.gradeScaleId !== before.gradeScaleId) changes.gradeScaleId = values.gradeScaleId || null;
    if (values.description.trim() !== before.description) changes.description = values.description.trim();
  }

  const validate = () => {
    const e: Record<string, string> = {};
    if (!values.examName.trim()) e.examName = "Give the exam a name";
    if (values.startDate && values.endDate && values.endDate < values.startDate)
      e.endDate = "Must be on or after the start date";
    /* Inside the academic year (the API refuses the same, AUD-059) */
    if (inYear) {
      const outside = (d: string) => !!d && (d < inYear.startDate || d > inYear.endDate);
      const within = `Must be within ${inYear.yearName} (${formatDate(inYear.startDate)} to ${formatDate(inYear.endDate)})`;
      if (outside(values.startDate)) e.startDate = within;
      if (outside(values.endDate)) e.endDate = within;
    }
    form.setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    form.setFormError(null);
    if (!validate()) return;
    /* A taken name is the name's problem */
    const onError = (err: unknown) => {
      if (isApiError(err) && err.status === 409 && /already exists/i.test(err.message)) {
        form.setErrors({ examName: err.message });
        form.setFormError(null);
      } else form.setServerErrors(err);
    };
    if (exam) {
      if (!Object.keys(changes).length) return;
      update.mutate(
        { id: exam.id, version: exam.updatedAt, ...changes },
        {
          onSuccess: res => {
            toast.success(res.message);
            onClose();
          },
          onError
        }
      );
      return;
    }
    const body: ExamInput = { examName: values.examName.trim() };
    if (values.examType) body.examType = values.examType;
    if (values.startDate) body.startDate = values.startDate;
    if (values.endDate) body.endDate = values.endDate;
    if (values.gradeScaleId) body.gradeScaleId = values.gradeScaleId;
    if (values.description.trim()) body.description = values.description.trim();
    create.mutate(body, {
      onSuccess: res => {
        toast.success(res.message);
        onClose();
        navigate(`${EXAMS_PATH}/${res.data.id}`);
      },
      onError
    });
  };

  const busy = create.isPending || update.isPending;
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={exam ? `Edit ${exam.examName}` : "New exam"}
      subtitle={exam ? undefined : "Add papers for each section after creating it"}
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            form="exam-form"
            variant="primary"
            loading={busy}
            disabled={!!exam && !Object.keys(changes).length}
          >
            {exam ? "Save changes" : "Create exam"}
          </Button>
        </>
      }
    >
      <form id="exam-form" className="stack" onSubmit={submit} noValidate>
        <TextInput
          label="Name"
          required
          autoFocus
          maxLength={100}
          placeholder="Half-Yearly Examination"
          {...form.text("examName")}
        />
        <Field
          label="Type"
          error={errors.examType}
          hint="Final exams count as the year's result when there is no annual assessment scheme"
        >
          <RadioGroup
            aria-label="Exam type"
            options={exam ? EDIT_TYPE_OPTIONS : TYPE_OPTIONS}
            value={values.examType}
            onChange={v => form.set("examType", v)}
          />
        </Field>
        <div className="form-grid">
          <TextInput
            label="Starts"
            type="date"
            min={inYear?.startDate}
            max={inYear?.endDate}
            {...form.text("startDate")}
          />
          <TextInput
            label="Ends"
            type="date"
            min={values.startDate || inYear?.startDate}
            max={inYear?.endDate}
            {...form.text("endDate")}
          />
        </div>
        <Select
          label="Grade scale"
          value={values.gradeScaleId}
          onChange={e => form.set("gradeScaleId", e.target.value)}
          options={scales.map(s => ({
            value: s.id,
            label: s.name,
            description: s.isDefault ? "School default" : (s.description ?? undefined)
          }))}
          placeholder={scalesLoading ? "Loading scales…" : "The result policy's scale"}
          error={errors.gradeScaleId}
          hint="Leave empty to use the scale of the result policy that applies"
        />
        <Textarea label="Description" rows={2} maxLength={1000} {...form.text("description")} />
      </form>
    </Drawer>
  );
}
