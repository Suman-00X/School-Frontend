import { Badge, roleLabel } from "@/common/ui";
import type { AnnouncementStatus } from "../api/announcements";
import { isSending } from "../utils/sending";

export function AudienceBadges({ roles }: { roles: string[] }) {
  return (
    <span className="row" style={{ gap: 4 }}>
      {roles.map(r => (
        <Badge key={r} tone={r === "STUDENT" || r === "PARENT" ? "info" : "neutral"}>
          {roleLabel(r)}
        </Badge>
      ))}
    </span>
  );
}

const STATUS: Record<AnnouncementStatus, { label: string; tone: "neutral" | "info" | "success" }> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  SCHEDULED: { label: "Scheduled", tone: "info" },
  PUBLISHED: { label: "Published", tone: "success" }
};

export function AnnouncementStatusBadge({
  status,
  publishAt
}: {
  status: AnnouncementStatus;
  publishAt?: string | null;
}) {
  if (isSending({ status, publishAt }))
    return (
      <Badge tone="info" dot>
        Sending…
      </Badge>
    );
  return (
    <Badge tone={STATUS[status].tone} dot>
      {STATUS[status].label}
    </Badge>
  );
}
