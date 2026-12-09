import { Badge, Explained } from "@/common/ui";
import { formatDate, plural } from "@/common/utils/format";
import type { ExpiringDocument } from "../api/vehicles";
import "../../shared/components/transport.css";

/* "Insurance expired 3 days ago" (red), "Permit in 12 days" (amber) */
const documentText = (d: ExpiringDocument) => {
  if (d.isExpired) return `${d.label} expired ${plural(-d.daysLeft, "day")} ago`;
  if (d.daysLeft === 0) return `${d.label} expires today`;
  return `${d.label} in ${plural(d.daysLeft, "day")}`;
};

export function DocumentBadges({ documents }: { documents: ExpiringDocument[] }) {
  if (!documents.length) return <span className="muted">—</span>;
  return (
    <span className="doc-badges">
      {documents.map(d => (
        <Explained key={d.document} text={`${d.label}: ${formatDate(d.expiresOn)}`}>
          <Badge tone={d.isExpired ? "danger" : "warning"}>{documentText(d)}</Badge>
        </Explained>
      ))}
    </span>
  );
}
