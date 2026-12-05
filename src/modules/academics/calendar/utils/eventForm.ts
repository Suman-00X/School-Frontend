import { formatDate, hhmm } from "@/common/utils/format";
import {
  CLOSING_TYPES,
  EVENT_CATEGORIES,
  MAX_HOLIDAY_DAYS,
  OPEN_TYPES,
  STAFF_MEETINGS,
  type CalendarEvent,
  type CalendarEventInput,
  type CalendarEventPatch,
  type EventCategory,
  type EventType
} from "../api/calendar";
import { timetableBody, type Slot, type TimetableGroup } from "./timetableGroups";

export type EventValues = {
  eventType: EventType | "";
  category: EventCategory | "";
  examId: string;
  title: string;
  startDate: string;
  endDate: string;
  isHoliday: boolean;
  startTime: string;
  endTime: string;
  venue: string;
  classIds: string[];
  description: string;
};

export const blank = (date = ""): EventValues => ({
  eventType: "",
  category: "",
  examId: "",
  title: "",
  startDate: date,
  endDate: date,
  isHoliday: false,
  startTime: "",
  endTime: "",
  venue: "",
  classIds: [],
  description: ""
});

export const toValues = (e: CalendarEvent): EventValues => ({
  eventType: e.eventType,
  category: e.category ?? "",
  examId: e.examId ?? "",
  title: e.title,
  startDate: e.startDate,
  endDate: e.endDate,
  isHoliday: e.isHoliday,
  startTime: hhmm(e.startTime),
  endTime: hhmm(e.endTime),
  venue: e.venue ?? "",
  classIds: e.classIds ?? [],
  description: e.description ?? ""
});

export const eventDates = (e: Pick<CalendarEvent, "startDate" | "endDate">) =>
  e.endDate && e.endDate !== e.startDate
    ? `${formatDate(e.startDate)} – ${formatDate(e.endDate)}`
    : formatDate(e.startDate);

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;

export type TypeRules = {
  dates: "range" | "day" | "timetable";
  times: "none" | "optional" | "required";
  venue: boolean;
  classes: boolean;
  hint: string;
};

/* What each type asks for, as the API checks it */
export const RULES: Record<EventType, TypeRules> = {
  HOLIDAY: {
    dates: "range",
    times: "none",
    venue: false,
    classes: false,
    hint: `A day off, up to ${MAX_HOLIDAY_DAYS} days. The school is closed; no exam paper may fall on it.`
  },
  VACATION: {
    dates: "range",
    times: "none",
    venue: false,
    classes: false,
    hint: "A break of two days or more. The school is closed; no exam paper may fall in it."
  },
  EXAM: {
    dates: "timetable",
    times: "none",
    venue: false,
    classes: false,
    hint: "Its days come from the exam's timetable: give every paper a day and time. The school stays open."
  },
  EVENT: {
    dates: "range",
    times: "optional",
    venue: true,
    classes: true,
    hint: "For the whole school or some classes. Closing the school is allowed only on days without exam papers."
  },
  MEETING: {
    dates: "day",
    times: "required",
    venue: true,
    classes: true,
    hint: "On one day, with its hours. The school stays open."
  },
  OTHER: { dates: "range", times: "optional", venue: false, classes: false, hint: "Anything else on the calendar." }
};

/* Kinds whose label makes a good title ("Summer vacation"); a holiday is named for its day */
export const TITLE_FROM_KIND: EventType[] = ["VACATION", "EVENT", "MEETING"];

/* What the picked type (and kind) make of the form: which fields show and whether the school closes */
export const eventShape = (values: EventValues) => {
  const type = values.eventType || null;
  const rules = type ? RULES[type] : null;
  const isExam = type === "EXAM";
  const categories = type ? EVENT_CATEGORIES[type] : undefined;
  const staffMeeting = type === "MEETING" && STAFF_MEETINGS.includes(values.category as EventCategory);
  const showClasses = !!rules?.classes && !staffMeeting;
  const fixedClosed = type ? CLOSING_TYPES.includes(type) : false;
  const fixedOpen = type ? OPEN_TYPES.includes(type) : false;
  const closed = fixedClosed || (!fixedOpen && values.isHoliday);
  return { type, rules, isExam, categories, showClasses, fixedClosed, fixedOpen, closed };
};

export type EventShape = ReturnType<typeof eventShape>;

/* The field errors of the event's own fields (the exam timetable is checked on its own) */
export const eventFieldErrors = (
  values: EventValues,
  { type, rules, isExam, categories }: EventShape
): Record<string, string> => {
  const e: Record<string, string> = {};
  if (!type) e.eventType = "Pick a type";
  if (categories && !values.category) e.category = `Pick what kind of ${type!.toLowerCase()} it is`;
  if (!isExam && !values.title.trim()) e.title = "Give the event a name";
  if (rules && rules.dates !== "timetable") {
    if (!values.startDate) e.startDate = "Pick the day";
    else if (values.endDate && values.endDate < values.startDate) e.endDate = "On or after the first day";
    else if (values.endDate) {
      const n = days(values.startDate, values.endDate);
      if (type === "HOLIDAY" && n > MAX_HOLIDAY_DAYS)
        e.endDate = `At most ${MAX_HOLIDAY_DAYS} days; a longer break is a vacation`;
      if (type === "VACATION" && n < 2) e.endDate = "Two days or more; a single day off is a holiday";
    }
  }
  if (rules?.times === "required") {
    if (!values.startTime) e.startTime = "Pick the start";
    if (!values.endTime) e.endTime = "Pick the end";
  } else if (rules?.times === "optional" && !!values.startTime !== !!values.endTime)
    e[values.startTime ? "endTime" : "startTime"] = "Give both times, or neither";
  if (values.startTime && values.endTime && values.endTime <= values.startTime) e.endTime = "After the start";
  if (isExam && !values.examId) e.examId = "Pick the exam";
  return e;
};

type Timetable = { groups: TimetableGroup[]; slots: Record<string, Slot> };

/* The new event as the API takes it */
export const createBody = (
  values: EventValues,
  { type, rules, isExam, closed, showClasses }: EventShape,
  { groups, slots }: Timetable
): CalendarEventInput => {
  const b: CalendarEventInput = { eventType: type! };
  if (isExam)
    return {
      ...b,
      examId: values.examId,
      timetable: timetableBody(groups, slots),
      ...(values.description.trim() ? { description: values.description.trim() } : {})
    };
  Object.assign(b, {
    title: values.title.trim(),
    startDate: values.startDate,
    endDate: rules!.dates === "day" ? values.startDate : values.endDate || values.startDate,
    isHoliday: closed
  });
  if (values.category) b.category = values.category;
  if (values.startTime) Object.assign(b, { startTime: values.startTime, endTime: values.endTime });
  if (rules!.venue && values.venue.trim()) b.venue = values.venue.trim();
  if (showClasses && values.classIds.length) b.classIds = values.classIds;
  if (values.description.trim()) b.description = values.description.trim();
  return b;
};

/* Only what changed on an existing event, for PATCH */
export const eventChanges = (
  event: CalendarEvent | null,
  values: EventValues,
  { rules, isExam, closed, showClasses }: EventShape,
  { groups, slots, timetableChanged }: Timetable & { timetableChanged: boolean }
): CalendarEventPatch => {
  if (!event) return {};
  const was = toValues(event);
  const c: CalendarEventPatch = {};
  if (isExam) {
    if (timetableChanged) c.timetable = timetableBody(groups, slots);
  } else {
    const endDate = rules!.dates === "day" ? values.startDate : values.endDate || values.startDate;
    if (values.title.trim() !== was.title) c.title = values.title.trim();
    if (values.category && values.category !== was.category) c.category = values.category;
    if (values.startDate !== was.startDate) c.startDate = values.startDate;
    if (endDate !== was.endDate) c.endDate = endDate;
    if (closed !== was.isHoliday) c.isHoliday = closed;
    if (values.startTime !== was.startTime) c.startTime = values.startTime || null;
    if (values.endTime !== was.endTime) c.endTime = values.endTime || null;
    if (values.venue.trim() !== was.venue) c.venue = values.venue.trim();
    const ids = showClasses ? values.classIds : [];
    if ([...ids].sort().join() !== [...was.classIds].sort().join()) c.classIds = ids;
  }
  if (values.description.trim() !== was.description) c.description = values.description.trim();
  return c;
};
