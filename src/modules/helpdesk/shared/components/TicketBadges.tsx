import { Star } from "lucide-react";
import { Badge } from "@/common/ui";
import {
  PRIORITY_TONES,
  STATUS_LABELS,
  STATUS_TONES,
  priorityLabel,
  type TicketPriority,
  type TicketStatus
} from "../api/helpdesk";
import "./helpdesk.css";

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return (
    <Badge tone={STATUS_TONES[status]} dot>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return <Badge tone={PRIORITY_TONES[priority]}>{priorityLabel(priority)}</Badge>;
}

/* Read-only stars: "4 of 5" */
export function Stars({ value }: { value: number }) {
  return (
    <span className="hd-stars hd-stars-static" role="img" aria-label={`${value} of 5`} title={`${value} of 5`}>
      {[1, 2, 3, 4, 5].map(n => (
        <span key={n} className={n <= value ? "is-on" : undefined}>
          <Star size={15} />
        </span>
      ))}
    </span>
  );
}

/* Pick 1–5 stars */
export function StarPicker({
  value,
  onChange,
  disabled
}: {
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  const words = ["", "Very poor", "Poor", "Okay", "Good", "Excellent"];
  return (
    <span className="hd-stars" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} of 5: ${words[n]}`}
          title={words[n]}
          className={`hd-star${n <= value ? " is-on" : ""}`}
          disabled={disabled}
          onClick={() => onChange(n)}
        >
          <Star size={22} />
        </button>
      ))}
    </span>
  );
}
