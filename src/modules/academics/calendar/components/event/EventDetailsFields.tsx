import type { useForm } from "@/common/hooks";
import { Field, MultiSelect, Switch, TextInput } from "@/common/ui";
import { eventTypeLabel } from "../../api/calendar";
import type { EventShape, EventValues, TypeRules } from "../../utils/eventForm";

/* An event's own details (every type but an exam): title, days, hours, venue, classes, closed */
export function EventDetailsFields({
  form,
  shape,
  rules,
  yearStart,
  yearEnd,
  classOptions,
  onStartChange
}: {
  form: ReturnType<typeof useForm<EventValues>>;
  shape: EventShape;
  rules: TypeRules;
  yearStart: string | undefined;
  yearEnd: string | undefined;
  classOptions: { value: string; label: string }[];
  onStartChange: (date: string) => void;
}) {
  const { values } = form;
  const { type, showClasses, fixedClosed, fixedOpen, closed } = shape;
  return (
    <>
      <TextInput
        label="Title"
        required
        maxLength={150}
        placeholder={type === "HOLIDAY" ? "Diwali" : type === "MEETING" ? "Parent-teacher meeting" : "Annual day"}
        {...form.text("title")}
      />
      <div className="form-grid">
        <TextInput
          label={rules.dates === "day" ? "Day" : "From"}
          type="date"
          required
          min={yearStart}
          max={yearEnd}
          {...form.text("startDate")}
          onChange={e => onStartChange(e.target.value)}
        />
        {rules.dates === "range" && (
          <TextInput
            label="To"
            type="date"
            min={values.startDate || yearStart}
            max={yearEnd}
            hint={type === "VACATION" ? "At least the next day" : "Same day for a one-day event"}
            {...form.text("endDate")}
          />
        )}
      </div>
      {rules.times !== "none" && (
        <div className="form-grid">
          <TextInput
            label="Starts"
            type="time"
            required={rules.times === "required"}
            hint={rules.times === "optional" ? "Optional: leave both empty for all day" : undefined}
            {...form.text("startTime")}
          />
          <TextInput label="Ends" type="time" required={rules.times === "required"} {...form.text("endTime")} />
        </div>
      )}
      {rules.venue && (
        <TextInput
          label="Venue"
          maxLength={100}
          placeholder={type === "MEETING" ? "Classrooms" : "School ground"}
          {...form.text("venue")}
        />
      )}
      {showClasses && (
        <MultiSelect
          label="For"
          noun="classes"
          searchable
          options={classOptions}
          value={values.classIds}
          onChange={ids => form.set("classIds", ids)}
          placeholder="Whole school"
          hint={
            type === "MEETING"
              ? "The classes whose parents are invited; none for every class"
              : "The classes taking part; none for the whole school"
          }
        />
      )}
      {/* Same place for every type: a switch, or a fixed note */}
      <Field
        hint={
          fixedClosed
            ? `${eventTypeLabel(type!)}s always close the school`
            : fixedOpen
              ? `The school stays open for a ${type!.toLowerCase()}`
              : "Closed days don't count as working days for attendance; no exam paper may fall on them"
        }
      >
        <Switch
          label="School closed"
          checked={closed}
          disabled={fixedClosed || fixedOpen}
          onChange={v => form.set("isHoliday", v)}
        />
      </Field>
    </>
  );
}
