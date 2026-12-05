/* academics/calendar: the public API for other submodules and modules (its pages: ./routes.tsx) */
/* For the portal's calendar (PO-09): the same month view, read-only */
export {
  useEventsBetween,
  useWorkingDays,
  eventTone,
  eventTypeLabel,
  EVENT_TYPES,
  closedReason,
  type CalendarEvent
} from "./api/calendar";
