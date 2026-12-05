import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { useForm } from "@/common/hooks";
import { Select, TextInput } from "@/common/ui";
import { EXAMS_PATH } from "../../../exams/api/exams";
import {
  categoryLabel,
  CLOSING_TYPES,
  EVENT_TYPES,
  eventTypeLabel,
  STAFF_MEETINGS,
  type CalendarEvent,
  type EventCategory,
  type EventType
} from "../../api/calendar";
import { RULES, TITLE_FROM_KIND, type EventShape, type EventValues } from "../../utils/eventForm";

const typeOptions = EVENT_TYPES.map(t => ({ value: t.value, label: t.label, description: t.description }));

/* The event's type (fixed once the event exists), then what kind it is, or which exam.
   Picking a type or kind clears what no longer applies and may name the event. */
export function EventKindFields({
  form,
  shape,
  event,
  examOptions,
  examsLoading,
  examLink
}: {
  form: ReturnType<typeof useForm<EventValues>>;
  shape: EventShape;
  event: CalendarEvent | null;
  examOptions: { value: string; label: string; description?: string }[];
  examsLoading: boolean;
  examLink: ReactNode;
}) {
  const { values, errors } = form;
  const { type, isExam, categories } = shape;

  const setType = (t: EventType) => {
    form.set("eventType", t);
    form.set("category", "");
    form.set("examId", "");
    form.set("isHoliday", CLOSING_TYPES.includes(t));
    if (RULES[t].dates === "day") form.set("endDate", values.startDate);
    if (RULES[t].times === "none") {
      form.set("startTime", "");
      form.set("endTime", "");
    }
    if (
      TITLE_FROM_KIND.includes(values.eventType as EventType) &&
      values.title === categoryLabel(values.eventType as EventType, values.category || null)
    )
      form.set("title", "");
  };

  const setCategory = (c: EventCategory) => {
    const previous = categoryLabel(type!, values.category || null);
    form.set("category", c);
    if (TITLE_FROM_KIND.includes(type!) && (!values.title.trim() || values.title === previous))
      form.set("title", categoryLabel(type!, c));
    if (type === "MEETING" && STAFF_MEETINGS.includes(c)) form.set("classIds", []);
  };

  return (
    <div className="form-grid">
      {event ? (
        <TextInput
          label="Type"
          value={eventTypeLabel(event.eventType)}
          disabled
          hint="Fixed once added: delete and add again to change it"
        />
      ) : (
        <Select
          label="Type"
          required
          options={typeOptions}
          value={values.eventType}
          placeholder="Pick a type"
          error={errors.eventType}
          onChange={e => setType(e.target.value as EventType)}
        />
      )}
      {categories && (
        <Select
          label="Kind"
          required
          options={categories}
          value={values.category}
          placeholder={`What kind of ${type!.toLowerCase()}`}
          error={errors.category}
          onChange={e => setCategory(e.target.value as EventCategory)}
        />
      )}
      {isExam &&
        (event ? (
          <TextInput label="Exam" value={event.title} disabled hint={examLink || undefined} />
        ) : (
          <Select
            label="Exam"
            required
            searchable
            options={examOptions}
            value={values.examId}
            placeholder={examsLoading ? "Loading exams…" : examOptions.length ? "Which exam" : "No exam left to add"}
            hint={
              <>
                Missing one? Create it on <Link to={EXAMS_PATH}>Exams</Link>
              </>
            }
            error={errors.examId}
            onChange={e => form.set("examId", e.target.value)}
          />
        ))}
    </div>
  );
}
