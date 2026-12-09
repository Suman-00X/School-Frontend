import { useEffect, useEffectEvent, type FormEvent } from "react";
import { isApiError } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { DeleteRecordButton } from "@/common/components/delete-record";
import { useForm } from "@/common/hooks";
import {
  Badge,
  Button,
  Checkbox,
  DescriptionList,
  Drawer,
  Field,
  Switch,
  TextInput,
  Textarea,
  useToast
} from "@/common/ui";
import { formatDate, formatDateTime } from "@/common/utils/format";
import {
  ACADEMIC_YEARS_PATH,
  createAcademicYear,
  deleteAcademicYear,
  offDaysLabel,
  SATURDAY,
  SATURDAY_WEEKS,
  updateAcademicYear,
  useAcademicYearMutation,
  WEEKDAYS,
  type AcademicYearInput,
  type AcademicYearRecord
} from "../api/academicYears";
import { isDate, latestEndFor, MAX_YEAR_MONTHS, yearDatesProblem, yearNameFor } from "../utils/yearName";
import "./academicYears.css";

type Values = {
  startDate: string;
  endDate: string;
  weeklyOffDays: number[];
  offSaturdays: number[];
  description: string;
  isCurrent: boolean;
};

/* What a new year can start from, e.g. the year after the one being closed */
export type AcademicYearDraft = Partial<Pick<Values, "startDate" | "endDate" | "weeklyOffDays" | "offSaturdays">>;

const EMPTY: Values = {
  startDate: "",
  endDate: "",
  weeklyOffDays: [0],
  offSaturdays: [],
  description: "",
  isCurrent: false
};

const toValues = (y: AcademicYearRecord): Values => ({
  startDate: y.startDate,
  endDate: y.endDate,
  weeklyOffDays: [...y.weeklyOffDays].sort(),
  offSaturdays: [...(y.offSaturdays ?? [])].sort(),
  description: y.description ?? "",
  isCurrent: y.isCurrent
});

/* The fields that changed (PATCH); the API refuses null for description, so "" clears it.
   The name is never sent: new dates rename the year. */
function patchOf(before: Values, now: Values): Partial<AcademicYearInput> {
  const out: Partial<AcademicYearInput> = {};
  if (now.startDate !== before.startDate) out.startDate = now.startDate;
  if (now.endDate !== before.endDate) out.endDate = now.endDate;
  if (now.weeklyOffDays.join() !== before.weeklyOffDays.join()) out.weeklyOffDays = now.weeklyOffDays;
  if (now.offSaturdays.join() !== before.offSaturdays.join()) out.offSaturdays = now.offSaturdays;
  if (now.description.trim() !== before.description) out.description = now.description.trim();
  if (now.isCurrent && !before.isCurrent) out.isCurrent = true;
  return out;
}

/* The server's date-range refusals (overlap, too long, too many calendar years, same name):
   they belong to the dates, not to one of them */
const isDatesError = (err: unknown) =>
  isApiError(err) &&
  ((err.status === 409 && /overlap|already exists|archived/i.test(err.message)) ||
    (err.status === 422 && /academic year|yearName/i.test(err.message)));

const RULES = `A year lasts at most ${MAX_YEAR_MONTHS} months, spans at most two calendar years and may not overlap another year.`;

/* AC-01 drawer. Create (year = null, prefilled from `draft`) or view/edit one year. No name field: the name comes from the
   dates and is previewed live. Archived years and readers without update see it read-only. */
export function AcademicYearDrawer({
  open,
  year,
  draft,
  canEdit,
  onClose
}: {
  open: boolean;
  year: AcademicYearRecord | null;
  draft?: AcademicYearDraft;
  canEdit: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const { can } = useAuth();
  const { years } = useAcademicYear();
  const form = useForm<Values>(EMPTY);
  const create = useAcademicYearMutation(createAcademicYear, { everything: v => !!v.isCurrent });
  /* Making a year current changes the default year on every page */
  const update = useAcademicYearMutation(updateAcademicYear, { everything: v => !!v.isCurrent });
  const { values, errors } = form;

  /* Filled when the drawer opens or shows another year */
  const fill = useEffectEvent(() => {
    form.reset(year ? toValues(year) : { ...EMPTY, ...draft });
  });
  useEffect(() => {
    if (open) fill();
  }, [open, year?.id]);

  const editable = canEdit && !year?.archivedAt;
  const changes = year ? patchOf(toValues(year), values) : null;

  const { startDate, endDate } = values;
  const ordered = isDate(startDate) && isDate(endDate) && endDate > startDate;
  /* Unchanged dates keep the stored name (a year named before names were derived keeps its own)
     and aren't re-checked: the server only checks dates that are sent */
  const datesChanged = !year || startDate !== year.startDate || endDate !== year.endDate;
  const derived = !datesChanged && year ? year.yearName : ordered ? yearNameFor(startDate, endDate) : null;
  const rangeProblem = datesChanged ? yearDatesProblem(startDate, endDate, years, year?.id) : null;
  /* One reserved line pair under the dates: the server's refusal, else a broken rule, else the rules */
  const datesError = errors.dates ?? rangeProblem;
  const datesHint = isDate(startDate)
    ? `Ends by ${formatDate(latestEndFor(startDate))} at the latest. ${RULES}`
    : RULES;

  const setDate = (key: "startDate" | "endDate", value: string) => {
    form.set(key, value);
    form.setErrors(e => {
      if (!e.dates) return e;
      const next = { ...e };
      delete next.dates;
      return next;
    });
  };

  const toggle = (list: number[], n: number) => (list.includes(n) ? list.filter(x => x !== n) : [...list, n].sort());

  /* Every Saturday off makes the chosen Saturdays moot: they are cleared */
  const toggleDay = (d: number) => {
    const days = toggle(values.weeklyOffDays, d);
    form.set("weeklyOffDays", days);
    if (days.includes(SATURDAY)) form.set("offSaturdays", []);
  };
  const allSaturdaysOff = values.weeklyOffDays.includes(SATURDAY);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!startDate) e.startDate = "Pick the first day";
    if (!endDate) e.endDate = "Pick the last day";
    else if (startDate && endDate <= startDate) e.endDate = "Must be after the start date";
    if (values.weeklyOffDays.length > 6) e.weeklyOffDays = "At least one day must be a school day";
    form.setErrors(e);
    return Object.keys(e).length === 0 && !rangeProblem;
  };

  const onError = (err: unknown) => {
    if (isDatesError(err)) {
      form.setErrors({ dates: (err as Error).message });
      form.setFormError(null);
    } else form.setServerErrors(err);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.setFormError(null);
    if (!validate()) return;
    const done = (res: { message: string }) => {
      toast.success(res.message);
      onClose();
    };
    if (!year) {
      const body: AcademicYearInput = {
        startDate,
        endDate,
        weeklyOffDays: values.weeklyOffDays,
        offSaturdays: values.offSaturdays,
        isCurrent: values.isCurrent
      };
      if (values.description.trim()) body.description = values.description.trim();
      create.mutate(body, { onSuccess: done, onError });
    } else if (changes && Object.keys(changes).length)
      update.mutate({ id: year.id, version: year.updatedAt, ...changes }, { onSuccess: done, onError });
  };

  const busy = create.isPending || update.isPending;
  const title = year ? year.yearName : "New academic year";
  const badges = year && (
    <span className="row">
      {year.isCurrent && <Badge tone="success">Current</Badge>}
      {year.archivedAt && <Badge>Archived</Badge>}
    </span>
  );

  if (year && !editable)
    return (
      <Drawer open={open} onClose={onClose} title={title} subtitle={badges}>
        <DescriptionList
          columns={1}
          items={[
            { label: "Dates", value: `${formatDate(year.startDate)} – ${formatDate(year.endDate)}` },
            { label: "Weekly off days", value: offDaysLabel(year.weeklyOffDays, year.offSaturdays) },
            { label: "Description", value: year.description },
            { label: "Stopped being current", value: formatDateTime(year.currentUntil), hidden: !year.currentUntil },
            {
              label: "Archived",
              value: `${formatDateTime(year.archivedAt)}. Its dates and academic records are read-only${canEdit ? "; unarchive it to change them" : ""}.`,
              hidden: !year.archivedAt
            }
          ]}
        />
      </Drawer>
    );

  const current = years.find(y => y.isCurrent && y.id !== year?.id);
  const currentHint = current
    ? `Replaces ${current.yearName} as the default year. Teachers keep ${current.yearName} sections a month.`
    : "The current year is the default everywhere.";

  /* An edit renames the year when its dates give another name */
  const renameNote = year && derived && derived !== year.yearName ? ` · renamed from ${year.yearName} when saved` : "";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      subtitle={badges}
      footerStatus={form.formError}
      footer={
        <>
          {year && canEdit && !year.isCurrent && !year.archivedAt && can("academics.academicYears.remove") && (
            <DeleteRecordButton
              what={`academic year ${year.yearName}`}
              message="Only a year nothing belongs to yet (no sections, exams, fees or calendar) can be deleted. This cannot be undone."
              remove={() => deleteAcademicYear(year.id)}
              path={`${ACADEMIC_YEARS_PATH}/${year.id}`}
              invalidate={[ACADEMIC_YEARS_PATH]}
              onDeleted={onClose}
            />
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            form="academic-year-form"
            variant="primary"
            loading={busy}
            disabled={!!changes && !Object.keys(changes).length}
          >
            {year ? "Save changes" : "Create year"}
          </Button>
        </>
      }
    >
      <form id="academic-year-form" className="stack" onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextInput
            label="Starts"
            type="date"
            required
            autoFocus={!year}
            className={datesError ? "invalid" : undefined}
            {...form.text("startDate")}
            onChange={e => setDate("startDate", e.target.value)}
          />
          <TextInput
            label="Ends"
            type="date"
            required
            min={startDate || undefined}
            max={isDate(startDate) ? latestEndFor(startDate) : undefined}
            className={datesError ? "invalid" : undefined}
            {...form.text("endDate")}
            onChange={e => setDate("endDate", e.target.value)}
          />
        </div>
        {/* Fixed height: the name line and two reserved lines for the rules or the refusal */}
        <div className="year-dates-summary">
          <div className="year-name-preview" title={derived ? `Name: ${derived}${renameNote}` : undefined}>
            <span className="muted">Name</span>
            {derived ? <strong>{derived}</strong> : <span className="muted">comes from the dates, e.g. 2026-27</span>}
            {renameNote && <span className="muted">{renameNote}</span>}
          </div>
          <div
            className={`year-rules${datesError ? " field-error" : ""}`}
            role={datesError ? "alert" : undefined}
            title={datesError ?? datesHint}
          >
            {datesError ?? datesHint}
          </div>
        </div>
        <Field label="Weekly off days" hint="Days with no school every week" error={errors.weeklyOffDays}>
          <div className="row" role="group" aria-label="Weekly off days" style={{ gap: 14 }}>
            {WEEKDAYS.map((d, i) => (
              <Checkbox key={d} label={d} checked={values.weeklyOffDays.includes(i)} onChange={() => toggleDay(i)} />
            ))}
          </div>
        </Field>
        <Field
          label="Saturdays off"
          hint={
            allSaturdaysOff
              ? "Every Saturday is already a weekly off day"
              : "Saturdays of each month with no school, e.g. the 2nd Saturday"
          }
        >
          <div className="row" role="group" aria-label="Saturdays off" style={{ gap: 14 }}>
            {SATURDAY_WEEKS.map((w, i) => (
              <Checkbox
                key={w}
                label={w}
                disabled={allSaturdaysOff}
                checked={values.offSaturdays.includes(i + 1)}
                onChange={() => form.set("offSaturdays", toggle(values.offSaturdays, i + 1))}
              />
            ))}
          </div>
        </Field>
        <Textarea label="Description" rows={2} maxLength={1000} {...form.text("description")} />
        {!year?.isCurrent && (
          <Field hint={currentHint}>
            <Switch
              label="Make this the current year"
              checked={values.isCurrent}
              onChange={v => form.set("isCurrent", v)}
            />
          </Field>
        )}
      </form>
    </Drawer>
  );
}
