import { Info, Lock } from "lucide-react";
import { Badge } from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import {
  STATUS_LABELS,
  personName,
  type TicketFile,
  type TicketMessage,
  type TicketStatus,
  type TimelineEvent
} from "../api/helpdesk";
import { FileLinks } from "./TicketFiles";
import { actorName } from "../utils/timeline";
import "./helpdesk.css";

type Item = { at: string; message?: TicketMessage; event?: TimelineEvent };

/* Events worth a line in the conversation: a handler's note with a status change (on hold,
   resolved, closed), a move to another category, a withdrawal with a reason, the auto-close */
const inThread = (e: TimelineEvent) =>
  (e.kind === "STATUS_CHANGED" && !!e.details?.note) ||
  e.kind === "TRANSFERRED" ||
  (e.kind === "WITHDRAWN" && !!e.details?.note) ||
  e.kind === "AUTO_CLOSED";

const noteTitle = (e: TimelineEvent) => {
  const d = e.details ?? {};
  if (e.kind === "STATUS_CHANGED") return `Marked ${STATUS_LABELS[d.to as TicketStatus]?.toLowerCase() ?? d.to}`;
  if (e.kind === "TRANSFERRED") return `Moved to ${d.to}`;
  if (e.kind === "WITHDRAWN") return "Withdrawn";
  return "Closed automatically";
};

/* The conversation, oldest first: the description as the first post (with the ticket's own
   files), then replies, internal notes (handlers only, marked) and status notes.
   raiserName: "You" in the raiser's view; the raiser's name or "Anonymous" for handlers. */
export function TicketThread({
  description,
  createdAt,
  ticketFiles,
  messages,
  timeline,
  raiserName,
  link
}: {
  description: string;
  createdAt: string;
  ticketFiles: TicketFile[];
  messages: TicketMessage[];
  timeline: TimelineEvent[];
  raiserName: string;
  link: (fileId: string) => Promise<{ data: { url: string } }>;
}) {
  const items: Item[] = [
    ...messages.map(m => ({ at: m.createdAt, message: m })),
    ...timeline.filter(inThread).map(e => ({ at: e.createdAt, event: e }))
  ].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div className="hd-thread">
      <article className="hd-post is-raiser">
        <div className="hd-post-head">
          <span className="hd-post-author">{raiserName}</span>
          <span className="muted">raised the ticket</span>
          <span className="hd-post-time">{formatDateTime(createdAt)}</span>
        </div>
        <div className="hd-post-body">{description}</div>
        <FileLinks files={ticketFiles} link={link} />
      </article>
      {items.map(item =>
        item.message ? (
          <article
            key={item.message.id}
            className={`hd-post${item.message.byRaiser ? " is-raiser" : ""}${item.message.isInternal ? " is-internal" : ""}`}
          >
            <div className="hd-post-head">
              <span className="hd-post-author">
                {item.message.byRaiser ? raiserName : personName(item.message.author) || "Staff"}
              </span>
              {item.message.isInternal && (
                <Badge tone="warning">
                  <Lock size={11} /> Internal note
                </Badge>
              )}
              <span className="hd-post-time">{formatDateTime(item.message.createdAt)}</span>
            </div>
            <div className="hd-post-body">{item.message.body}</div>
            <FileLinks files={item.message.attachments} link={link} />
          </article>
        ) : (
          <div key={item.event!.id} className="hd-note">
            <Info size={15} />
            <div>
              <div>
                <strong>{noteTitle(item.event!)}</strong> · {actorName(item.event!, raiserName)} ·{" "}
                <span className="muted">{formatDateTime(item.event!.createdAt)}</span>
              </div>
              {item.event!.details?.note && <div className="hd-note-body">{item.event!.details.note}</div>}
            </div>
          </div>
        )
      )}
    </div>
  );
}
