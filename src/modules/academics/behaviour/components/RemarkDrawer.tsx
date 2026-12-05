import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useApiMutation, useForm } from "@/common/hooks";
import {
  Alert,
  Badge,
  Button,
  DescriptionList,
  Drawer,
  ErrorState,
  Field,
  RadioGroup,
  Select,
  SkeletonBlock,
  Switch,
  TextInput,
  Textarea,
  useToast
} from "@/common/ui";
import { formatDate, todayIso } from "@/common/utils/format";
import { StudentSelect } from "@/modules/users";
import {
  BEHAVIOUR_PATH,
  KIND_OF,
  MAX_POINTS,
  NEGATIVE_KINDS,
  REMARK_KINDS,
  SEVERITIES,
  SEVERITY_OF,
  createRemark,
  formatPoints,
  pointsSign,
  suits,
  updateRemark,
  useBehaviourCategories,
  useRemarkDetail,
  type BehaviourRemark,
  type RemarkInput,
  type RemarkKind,
  type RemarkSeverity
} from "../api/behaviour";
import { FollowUpPanel } from "./FollowUpPanel";
import { StaffNotes } from "./StaffNotes";

type Values = {
  studentId: string;
  occurredOn: string;
  kind: RemarkKind | "";
  severity: RemarkSeverity | "";
  categoryId: string;
  points: string;
  staffOnly: boolean;
  remark: string;
  actionTaken: string;
};

const EMPTY: Values = {
  studentId: "",
  occurredOn: "",
  kind: "",
  severity: "",
  categoryId: "",
  points: "",
  staffOnly: false,
  remark: "",
  actionTaken: ""
};

const toValues = (r: BehaviourRemark): Values => ({
  studentId: r.studentId,
  occurredOn: r.occurredOn,
  kind: r.kind,
  severity: r.severity ?? "",
  categoryId: r.categoryId,
  points: String(r.points),
  staffOnly: r.staffOnly,
  remark: r.remark,
  actionTaken: r.actionTaken ?? ""
});

/* AC-18: write a remark in a student's log book (no remark) or open one (remark, or remarkId
   from the follow-ups list). The student is fixed when the drawer is opened from their
   profile (studentId, named fixedName). Someone who may not change the remark (not its author,
   the principal or an admin) sees it read-only. An open entry also shows its follow-ups and
   the staff's private notes. */
export function RemarkDrawer({
  open,
  remark,
  remarkId,
  studentId,
  fixedName,
  onClose
}: {
  open: boolean;
  remark: BehaviourRemark | null;
  remarkId?: string | null;
  studentId?: string;
  fixedName?: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const { selected, readOnly } = useAcademicYear();
  const id = remark?.id ?? remarkId ?? null;
  const detail = useRemarkDetail(open ? id : null);
  const current: BehaviourRemark | null = detail.data ?? remark;
  const categories = useBehaviourCategories();
  const form = useForm<Values>(EMPTY);
  const { values, errors } = form;
  /* Points follow the category's default until the teacher types their own */
  const [pointsTouched, setPointsTouched] = useState(false);
  const create = useApiMutation(createRemark, { invalidate: [BEHAVIOUR_PATH] });
  const update = useApiMutation(updateRemark, { invalidate: [BEHAVIOUR_PATH] });
  const today = todayIso();
  const maxDate = selected && selected.endDate < today ? selected.endDate : today;

  /* Filled when the drawer opens, shows another remark or the remark was saved (adjusted while rendering) */
  const [seenOpen, setSeenOpen] = useState<{ open: boolean; id?: string; updatedAt?: string } | null>(null);
  if (!seenOpen || seenOpen.open !== open || seenOpen.id !== current?.id || seenOpen.updatedAt !== current?.updatedAt) {
    setSeenOpen({ open, id: current?.id, updatedAt: current?.updatedAt });
    if (open) {
      form.reset(current ? toValues(current) : { ...EMPTY, studentId: studentId ?? "", occurredOn: maxDate });
      setPointsTouched(!!current);
    }
  }

  const kind = values.kind || null;
  const negative = !!kind && NEGATIVE_KINDS.includes(kind);
  const category = categories.data?.find(c => c.id === values.categoryId);

  /* Active categories that suit the kind, plus the entry's own (even if deactivated since) */
  const categoryOptions = useMemo(() => {
    const rows = (categories.data ?? []).filter(c => !kind || suits(c.polarity, kind));
    const options = rows.map(c => ({ value: c.id, label: c.label, description: c.description ?? undefined }));
    if (current?.category && !options.some(o => o.value === current.categoryId))
      options.push({ value: current.categoryId, label: current.category.label, description: "No longer offered" });
    return options;
  }, [categories.data, kind, current]);

  /* The category's default points, earned or lost by kind */
  const defaultPoints = kind && category ? pointsSign(kind) * category.defaultPoints : 0;
  const setField = form.set;
  useEffect(() => {
    if (!pointsTouched && kind) setField("points", String(defaultPoints));
  }, [defaultPoints, kind, pointsTouched, setField]);

  const setKind = (next: RemarkKind) => {
    form.set("kind", next);
    if (!NEGATIVE_KINDS.includes(next)) form.set("severity", "");
    /* A category that doesn't suit the new kind is cleared */
    const chosen = categories.data?.find(c => c.id === values.categoryId);
    if (chosen && !suits(chosen.polarity, next)) form.set("categoryId", "");
    if (next === "NOTE") form.set("points", "0");
    else if (pointsTouched && values.kind && pointsSign(values.kind) !== pointsSign(next)) setPointsTouched(false);
  };

  const editable = !readOnly && (!current || !!current.canEdit);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!values.studentId) e.studentId = "Pick the student";
    if (!values.occurredOn) e.occurredOn = "Pick the day it happened";
    else if (values.occurredOn > today) e.occurredOn = "Can't be in the future";
    else if (selected && (values.occurredOn < selected.startDate || values.occurredOn > selected.endDate))
      e.occurredOn = `Must be within ${selected.yearName}`;
    if (!values.kind) e.kind = "Pick what kind of remark it is";
    if (negative && !values.severity) e.severity = "Pick how serious it is";
    if (!values.categoryId) e.categoryId = "Pick what it is about";
    if (kind && kind !== "NOTE") {
      const n = Number(values.points);
      const sign = pointsSign(kind);
      if (values.points.trim() === "" || !Number.isInteger(n)) e.points = "Give whole points";
      else if (sign > 0 && (n < 0 || n > MAX_POINTS)) e.points = `Appreciation earns 0 to ${MAX_POINTS} points`;
      else if (sign < 0 && (n > 0 || n < -MAX_POINTS))
        e.points = `A concern or incident loses 0 to −${MAX_POINTS} points`;
    }
    if (!values.remark.trim()) e.remark = "Write the remark";
    form.setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.setFormError(null);
    if (!validate()) return;
    const text = values.remark.trim();
    const action = values.actionTaken.trim();
    const points = kind === "NOTE" ? 0 : Number(values.points);
    const severity = negative ? (values.severity as RemarkSeverity) : null;
    const done = (res: { message: string }) => {
      toast.success(res.message);
      onClose();
    };
    if (!current) {
      const body: RemarkInput = {
        studentId: values.studentId,
        occurredOn: values.occurredOn,
        kind: values.kind as RemarkKind,
        categoryId: values.categoryId,
        points,
        staffOnly: values.staffOnly,
        remark: text
      };
      if (severity) body.severity = severity;
      if (action) body.actionTaken = action;
      return create.mutate(body, { onSuccess: done, onError: err => form.setServerErrors(err) });
    }
    const patch: Parameters<typeof updateRemark>[0] = { id: current.id };
    if (values.occurredOn !== current.occurredOn) patch.occurredOn = values.occurredOn;
    if (values.kind !== current.kind) patch.kind = values.kind as RemarkKind;
    if (severity !== current.severity) patch.severity = severity;
    if (values.categoryId !== current.categoryId) patch.categoryId = values.categoryId;
    if (points !== current.points) patch.points = points;
    if (values.staffOnly !== current.staffOnly) patch.staffOnly = values.staffOnly;
    if (text !== current.remark) patch.remark = text;
    if (action !== (current.actionTaken ?? "")) patch.actionTaken = action;
    if (Object.keys(patch).length === 1) return onClose();
    update.mutate(patch, { onSuccess: done, onError: err => form.setServerErrors(err) });
  };

  const studentName = current?.student
    ? `${current.student.user.firstName} ${current.student.user.lastName}`
    : undefined;
  const extras = detail.data && (
    <>
      <FollowUpPanel remark={detail.data} />
      <StaffNotes remark={detail.data} />
    </>
  );

  if (id && !current)
    return (
      <Drawer open={open} onClose={onClose} title="Behaviour remark" footer={<Button onClick={onClose}>Close</Button>}>
        {detail.error ? (
          <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
        ) : (
          <SkeletonBlock lines={8} />
        )}
      </Drawer>
    );

  if (current && !editable)
    return (
      <Drawer
        open={open}
        onClose={onClose}
        wide
        title="Behaviour remark"
        subtitle={studentName}
        footer={<Button onClick={onClose}>Close</Button>}
      >
        <div className="stack">
          <DescriptionList
            columns={2}
            items={[
              { label: "Kind", value: <Badge tone={KIND_OF[current.kind].tone}>{KIND_OF[current.kind].label}</Badge> },
              {
                label: "Severity",
                value: current.severity ? (
                  <Badge tone={SEVERITY_OF[current.severity].tone}>{SEVERITY_OF[current.severity].label}</Badge>
                ) : (
                  "—"
                )
              },
              { label: "About", value: current.category?.label ?? "—" },
              { label: "Merit points", value: formatPoints(current.points) },
              { label: "Happened on", value: formatDate(current.occurredOn) },
              {
                label: "Written by",
                value: current.recorder ? `${current.recorder.firstName} ${current.recorder.lastName}` : "—"
              },
              { label: "Remark", value: <span style={{ whiteSpace: "pre-wrap" }}>{current.remark}</span>, wide: true },
              { label: "Action taken", value: current.actionTaken ?? "—", wide: true },
              {
                label: "Family",
                value: current.staffOnly
                  ? "Staff only: not shown to the student or the parents"
                  : current.acknowledgedAt
                    ? `Acknowledged ${formatDate(current.acknowledgedAt)}`
                    : "Not yet acknowledged",
                wide: true
              }
            ]}
          />
          {!readOnly && (
            <p className="small muted">Only the teacher who wrote it, the principal or an admin can change it.</p>
          )}
          {extras}
        </div>
      </Drawer>
    );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      wide={!!current}
      title={current ? "Edit remark" : "Write a remark"}
      subtitle={
        current
          ? studentName
          : values.staffOnly
            ? "Staff only: the student and their parents won't see it."
            : "The student and their parents see it in the app."
      }
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>{current ? "Close" : "Cancel"}</Button>
          <Button variant="primary" type="submit" form="remark-form" loading={create.isPending || update.isPending}>
            {current ? "Save" : "Add to log book"}
          </Button>
        </>
      }
    >
      <div className="stack">
        <form id="remark-form" className="stack" onSubmit={submit} noValidate>
          {current?.acknowledgedAt && !current.staffOnly && (
            <Alert tone="info">
              A parent acknowledged this on {formatDate(current.acknowledgedAt)}. Saving a change asks them to
              acknowledge it again.
            </Alert>
          )}
          {!current &&
            (studentId ? (
              <TextInput label="Student" value={fixedName ?? ""} disabled readOnly />
            ) : (
              <StudentSelect
                required
                value={values.studentId}
                onChange={e => form.set("studentId", e.target.value)}
                error={errors.studentId}
                hint="Any student enrolled this year, also outside your sections"
              />
            ))}
          <Field label="Kind" required error={errors.kind}>
            <RadioGroup
              name="kind"
              aria-label="Kind"
              options={REMARK_KINDS.map(k => ({ value: k.value, label: k.label, description: k.description }))}
              value={values.kind}
              onChange={setKind}
            />
          </Field>
          {negative && (
            <Field label="Severity" required error={errors.severity}>
              <RadioGroup
                name="severity"
                aria-label="Severity"
                options={SEVERITIES}
                value={values.severity}
                onChange={v => form.set("severity", v)}
              />
            </Field>
          )}
          <div className="form-grid">
            <Select
              label="About"
              required
              {...form.text("categoryId")}
              onChange={e => {
                form.set("categoryId", e.target.value);
                if (!current) setPointsTouched(false);
              }}
              options={categoryOptions}
              placeholder={categories.isLoading ? "Loading categories…" : "Pick a category"}
              hint={kind ? undefined : "Pick the kind first to see the categories that fit"}
            />
            <TextInput
              label="Happened on"
              required
              type="date"
              min={selected?.startDate}
              max={maxDate}
              {...form.text("occurredOn")}
            />
          </div>
          {kind && kind !== "NOTE" && (
            <TextInput
              label="Merit points"
              type="number"
              step={1}
              min={pointsSign(kind) > 0 ? 0 : -MAX_POINTS}
              max={pointsSign(kind) > 0 ? MAX_POINTS : 0}
              {...form.text("points")}
              onChange={e => {
                setPointsTouched(true);
                form.set("points", e.target.value);
              }}
              hint={
                category
                  ? `${category.label}: ${formatPoints(defaultPoints)} by default. ${pointsSign(kind) > 0 ? "Earned" : "Lost"} on the student's points.`
                  : `${pointsSign(kind) > 0 ? "Earned" : "Lost"} on the student's points`
              }
            />
          )}
          <Textarea
            label="Remark"
            required
            rows={4}
            maxLength={2000}
            {...form.text("remark")}
            placeholder={
              values.staffOnly ? "What happened (only staff read this)" : "What happened, in words the family will read"
            }
          />
          <Textarea
            label="Action taken"
            rows={2}
            maxLength={1000}
            {...form.text("actionTaken")}
            placeholder="Optional: spoke to the student, parents called, detention…"
          />
          <Switch
            label="Staff only: hide from the student and the parents (no notice, no acknowledgement)"
            checked={values.staffOnly}
            onChange={v => form.set("staffOnly", v)}
          />
        </form>
        {extras}
      </div>
    </Drawer>
  );
}
