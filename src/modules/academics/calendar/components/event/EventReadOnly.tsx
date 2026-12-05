import { useMemo, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Badge, Button, DescriptionList, Drawer, Field, SkeletonBlock } from "@/common/ui";
import { hhmm } from "@/common/utils/format";
import { useExamPapers } from "../../../exams/api/exams";
import { useSectionOptions } from "../../../shared/hooks/useSectionOptions";
import {
  categoryLabel,
  eventTone,
  eventTypeLabel,
  STAFF_MEETINGS,
  type CalendarEvent,
  type EventCategory
} from "../../api/calendar";
import { eventDates, RULES } from "../../utils/eventForm";
import { ExamTimetableView } from "../ExamTimetableEditor";
import { groupPapers } from "../../utils/timetableGroups";

/* One event for those who can't change the calendar: its details, and an exam's timetable */
export function EventReadOnly({
  open,
  event,
  classNames,
  examLink,
  showTimetable,
  canDelete,
  deleting,
  onDelete,
  onClose
}: {
  open: boolean;
  event: CalendarEvent;
  classNames: (ids: string[] | null) => string;
  examLink: ReactNode;
  showTimetable: boolean;
  canDelete: boolean;
  deleting: boolean;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      wide={!!event.examId}
      title={event.title}
      subtitle={
        <Badge tone={eventTone(event.eventType)}>
          {categoryLabel(event.eventType, event.category) || eventTypeLabel(event.eventType)}
        </Badge>
      }
      footer={
        canDelete ? (
          <Button variant="danger" icon={<Trash2 />} loading={deleting} onClick={onDelete}>
            Delete
          </Button>
        ) : undefined
      }
    >
      <div className="stack">
        <DescriptionList
          columns={1}
          items={[
            { label: "Type", value: eventTypeLabel(event.eventType) },
            { label: "Dates", value: eventDates(event) },
            {
              label: "Hours",
              value: event.startTime ? `${hhmm(event.startTime)}–${hhmm(event.endTime)}` : null,
              hidden: !event.startTime
            },
            { label: "Venue", value: event.venue, hidden: !event.venue },
            {
              label: "For",
              value: classNames(event.classIds),
              hidden: !RULES[event.eventType].classes || STAFF_MEETINGS.includes(event.category as EventCategory)
            },
            { label: "School", value: event.isHoliday ? "Closed" : "Open as usual" },
            { label: "Description", value: event.description },
            { label: "Exam", value: examLink || null, hidden: !examLink }
          ]}
        />
        {event.examId && showTimetable && <ReadTimetable examId={event.examId} />}
      </div>
    </Drawer>
  );
}

/* The exam's timetable, read-only */
function ReadTimetable({ examId }: { examId: string }) {
  const papers = useExamPapers(examId);
  const sections = useSectionOptions();
  const groups = useMemo(() => groupPapers(papers.data ?? [], sections.byId), [papers.data, sections.byId]);
  if (papers.isLoading) return <SkeletonBlock lines={3} />;
  return groups.length ? (
    <Field label="Timetable">
      <ExamTimetableView groups={groups} />
    </Field>
  ) : null;
}
