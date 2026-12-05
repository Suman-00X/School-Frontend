import { formatDateTime } from "@/common/utils/format";
import type { TimelineEvent } from "../api/helpdesk";
import { actorName, eventText } from "../utils/timeline";
import "./helpdesk.css";

/* The activity timeline, oldest first. Events only handlers see have a grey dot. */
export function TicketTimeline({ events, raiserName }: { events: TimelineEvent[]; raiserName: string }) {
  if (!events.length) return <p className="small muted">Nothing yet.</p>;
  return (
    <ol className="hd-timeline">
      {events.map(e => (
        <li key={e.id}>
          <span
            className={`hd-timeline-dot${e.isPublic === false ? "" : " is-public"}`}
            title={e.isPublic === false ? "Only handlers see this" : undefined}
          />
          <span>
            <span>
              <strong>{actorName(e, raiserName)}</strong> · {eventText(e)}
            </span>
            <span className="hd-timeline-when" style={{ display: "block" }}>
              {formatDateTime(e.createdAt)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
