import {
  STATUS_LABELS,
  personName,
  priorityLabel,
  typeLabel,
  type TicketStatus,
  type TimelineEvent
} from "../api/helpdesk";

const status = (s: string | undefined) => (s ? (STATUS_LABELS[s as TicketStatus] ?? s) : "");

/* What happened, in a few words */
export function eventText(e: TimelineEvent) {
  const d = e.details ?? {};
  switch (e.kind) {
    case "CREATED":
      return "Raised the ticket";
    case "ASSIGNED":
      return `Assigned to ${d.name ?? "a handler"}`;
    case "UNASSIGNED":
      return "Unassigned";
    case "STATUS_CHANGED":
      return `${status(d.from)} → ${status(d.to)}${d.auto ? " (on reply)" : ""}`;
    case "TRANSFERRED":
      return `Moved from ${d.from} to ${d.to}`;
    case "PRIORITY_CHANGED":
      return `Priority ${priorityLabel(d.from ?? "")} → ${priorityLabel(d.to ?? "")}`;
    case "TYPE_CHANGED":
      return `Type ${typeLabel(d.from ?? "")} → ${typeLabel(d.to ?? "")}`;
    case "REOPENED":
      return "Reopened the ticket";
    case "RATED":
      return `Rated it ${d.rating} of 5`;
    case "WITHDRAWN":
      return "Withdrew the ticket";
    case "AUTO_CLOSED":
      return `Closed automatically ${d.days ?? 7} days after it was resolved`;
    default:
      return e.kind;
  }
}

/* Who did it. raiserName: "You" for the raiser, the raiser's name (or "Anonymous raiser") for handlers. */
export const actorName = (e: TimelineEvent, raiserName: string) =>
  e.byRaiser ? raiserName : e.actor ? personName(e.actor) : e.kind === "AUTO_CLOSED" ? "System" : "Someone";
