import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiList, useApiMutation, useForm } from "@/common/hooks";
import { Badge, Button, Drawer, Field, SkeletonBlock, Textarea, useConfirm, useToast } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { byClassOrder, CLASSES_PATH, type SchoolClass } from "../../classes/api/classes";
import { EXAMS_PATH, examPath, useAllExams, useExamPapers } from "../../exams/api/exams";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import {
  closedReason,
  createEvent,
  deleteEvent,
  EVENTS_PATH,
  eventTone,
  eventTypeLabel,
  updateEvent,
  useEventsBetween,
  useWorkingDays,
  WORKING_DAYS_PATH,
  type CalendarEvent
} from "../api/calendar";
import {
  blank,
  createBody,
  eventChanges,
  eventDates,
  eventFieldErrors,
  eventShape,
  toValues,
  type EventValues
} from "../utils/eventForm";
import { EventDetailsFields } from "./event/EventDetailsFields";
import { EventKindFields } from "./event/EventKindFields";
import { EventReadOnly } from "./event/EventReadOnly";
import { ExamTimetableEditor } from "./ExamTimetableEditor";
import { groupPapers, validateTimetable, type Slot, type TimetableGroup } from "../utils/timetableGroups";

/* AC-05 drawer: a new event (event = null, optionally on a clicked day) or one event to view,
   edit or delete. Pick the type, then what kind it is (or which exam), then its details.
   Read-only for those who can't change the calendar, or in an archived year. */
export function EventDrawer({
  open,
  event,
  date,
  canEdit,
  canDelete,
  onClose
}: {
  open: boolean;
  event: CalendarEvent | null;
  /* New event on this day */
  date?: string;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const { can } = useAuth();
  const { selected: year } = useAcademicYear();
  const form = useForm<EventValues>(blank());
  const [slots, setSlots] = useState<Record<string, Slot>>({});
  const [slotErrors, setSlotErrors] = useState<Record<string, string>>({});
  const invalidate = [EVENTS_PATH, WORKING_DAYS_PATH, EXAMS_PATH];
  const create = useApiMutation(createEvent, { invalidate });
  const update = useApiMutation(updateEvent, { invalidate });
  const remove = useApiMutation(deleteEvent, { invalidate });
  const { values } = form;
  const shape = eventShape(values);
  const { rules, isExam } = shape;

  /* Exams of the year, those already on the calendar, their papers, sections and closed days */
  const exams = useAllExams(open && isExam);
  const examEvents = useEventsBetween(
    year?.startDate ?? "",
    year?.endDate ?? "",
    "EXAM",
    year?.id,
    open && isExam && !event
  );
  const papers = useExamPapers(open && isExam ? values.examId : null);
  const sections = useSectionOptions(open && isExam);
  const closedDays = useWorkingDays(year?.startDate ?? "", year?.endDate ?? "", year?.id, open && isExam);
  const classes = useApiList<SchoolClass>(CLASSES_PATH, { limit: 100 }, { enabled: open && !!rules?.classes });

  const groups = useMemo(() => groupPapers(papers.data ?? [], sections.byId), [papers.data, sections.byId]);
  const closedOn = useMemo(
    () => new Map((closedDays.data?.closedDays ?? []).map(c => [c.date, closedReason(c)])),
    [closedDays.data]
  );

  /* Opening the drawer (on another event or day) starts the form over; done while rendering, so
     the form never shows the previous event's values */
  const openFor = open ? `${event?.id}|${date}` : null;
  const [shownFor, setShownFor] = useState<string | null>(null);
  if (shownFor !== openFor) {
    setShownFor(openFor);
    if (openFor !== null) {
      form.reset(event ? toValues(event) : blank(date));
      setSlots(Object.fromEntries(groups.map(g => [g.key, g.initial])));
      setSlotErrors({});
    }
  }

  /* The exam's papers arrive: the timetable starts from their current schedule */
  const [slotsFrom, setSlotsFrom] = useState<TimetableGroup[] | null>(null);
  if (slotsFrom !== groups) {
    setSlotsFrom(groups);
    setSlots(Object.fromEntries(groups.map(g => [g.key, g.initial])));
    setSlotErrors({});
  }

  const askDelete = async () => {
    if (!event) return;
    const ok = await confirm({
      title: `Delete ${event.title}?`,
      message: `${event.title} (${eventDates(event)}) is removed from the calendar.${event.isHoliday ? " Those days become school days again." : ""}${event.examId ? " The exam and its papers' dates stay as they are." : ""}`,
      confirmLabel: "Delete event"
    });
    if (ok)
      remove.mutate(event.id, {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: err => toast.error(err)
      });
  };

  const classOptions = (classes.rows ? [...classes.rows].sort(byClassOrder) : []).map(c => ({
    value: c.id,
    label: c.className
  }));
  const classNames = (ids: string[] | null) => {
    if (!ids?.length) return "Whole school";
    const byId = new Map((classes.rows ?? []).map(c => [c.id, c.className]));
    return ids.map(id => byId.get(id) ?? "A class").join(", ");
  };

  const examLink = event?.examId && can("academics.exams.read") && (
    <Link to={examPath(event.examId)} onClick={onClose}>
      Open the exam
    </Link>
  );

  if (event && !canEdit)
    return (
      <EventReadOnly
        open={open}
        event={event}
        classNames={classNames}
        examLink={examLink}
        showTimetable={can("academics.exams.read")}
        canDelete={canDelete}
        deleting={remove.isPending}
        onDelete={() => void askDelete()}
        onClose={onClose}
      />
    );

  const takenExams = new Set((examEvents.data ?? []).map(e => e.examId).filter(Boolean));
  const examOptions = exams.exams
    .filter(x => !takenExams.has(x.id) || x.id === event?.examId)
    .map(x => ({
      value: x.id,
      label: x.examName,
      description: x.startDate
        ? eventDates({ startDate: x.startDate, endDate: x.endDate ?? x.startDate })
        : "No dates yet"
    }));
  const pickedExam = exams.exams.find(x => x.id === values.examId);

  const setStart = (v: string) => {
    form.set("startDate", v);
    if (rules?.dates === "day" || !values.endDate || values.endDate < v || values.endDate === values.startDate)
      form.set("endDate", v);
  };

  const validate = () => {
    const e = eventFieldErrors(values, shape);
    form.setErrors(e);
    const se = isExam ? validateTimetable(groups, slots, d => closedOn.get(d) ?? null) : {};
    setSlotErrors(se);
    if (isExam && values.examId && !groups.length && !papers.isLoading) {
      form.setFormError("The exam has no papers yet: add them on the exam's page first");
      return false;
    }
    return !Object.keys(e).length && !Object.keys(se).length;
  };

  const timetableChanged = groups.some(g => {
    const s = slots[g.key];
    return (
      g.differs ||
      !s ||
      s.examDate !== g.initial.examDate ||
      s.startTime !== g.initial.startTime ||
      s.endTime !== g.initial.endTime
    );
  });

  const changes = () => eventChanges(event, values, shape, { groups, slots, timetableChanged });
  const unchanged = !!event && !Object.keys(changes()).length;

  /* Field errors come back by name; the timetable's and type rules' 409/422 messages go to the footer */
  const onError = (err: unknown) => {
    if (isApiError(err) && err.isValidation) form.setServerErrors(err);
    else form.setFormError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.setFormError(null);
    if (!validate()) return;
    const done = (res: { message: string }) => {
      toast.success(res.message);
      onClose();
    };
    if (event) update.mutate({ id: event.id, ...changes() }, { onSuccess: done, onError });
    else create.mutate(createBody(values, shape, { groups, slots }), { onSuccess: done, onError });
  };

  const subtitle = event ? (
    <Badge tone={eventTone(event.eventType)}>{eventTypeLabel(event.eventType)}</Badge>
  ) : (
    `In ${year?.yearName ?? "the year"} (${formatDate(year?.startDate)} – ${formatDate(year?.endDate)})`
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      wide={isExam && !!values.examId}
      title={event ? event.title : "New event"}
      subtitle={subtitle}
      footerStatus={form.formError}
      footer={
        <>
          {event && canDelete && (
            <Button variant="ghost" icon={<Trash2 />} loading={remove.isPending} onClick={() => void askDelete()}>
              Delete
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            form="event-form"
            variant="primary"
            loading={create.isPending || update.isPending}
            disabled={unchanged}
          >
            {event ? "Save changes" : isExam ? "Add exam to calendar" : "Add to calendar"}
          </Button>
        </>
      }
    >
      <form id="event-form" className="stack" onSubmit={submit} noValidate>
        {/* 1. The type (fixed once the event exists), 2. what kind, or which exam */}
        <EventKindFields
          form={form}
          shape={shape}
          event={event}
          examOptions={examOptions}
          examsLoading={exams.isLoading}
          examLink={examLink}
        />

        {rules && <p className="small muted">{rules.hint}</p>}

        {rules && !isExam && (
          <EventDetailsFields
            form={form}
            shape={shape}
            rules={rules}
            yearStart={year?.startDate}
            yearEnd={year?.endDate}
            classOptions={classOptions}
            onStartChange={setStart}
          />
        )}

        {isExam && values.examId && (
          <Field
            label="Timetable"
            required
            hint="Every paper needs a day and time; the exam's days on the calendar are its first and last paper's"
          >
            {papers.isLoading || sections.isLoading ? (
              <SkeletonBlock lines={4} />
            ) : groups.length ? (
              <ExamTimetableEditor
                groups={groups}
                slots={slots}
                onChange={setSlots}
                errors={slotErrors}
                min={year?.startDate}
                max={year?.endDate}
              />
            ) : (
              <p className="small">
                {pickedExam?.examName ?? "The exam"} has no papers yet. Add its papers on{" "}
                <Link to={examPath(values.examId)}>the exam&apos;s page</Link> first, then come back to set its
                timetable.
              </p>
            )}
          </Field>
        )}

        {rules && <Textarea label="Description" rows={3} maxLength={1000} {...form.text("description")} />}
      </form>
    </Drawer>
  );
}
