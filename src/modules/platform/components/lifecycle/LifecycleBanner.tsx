import { Alert } from "@/common/ui";
import { formatDate, formatDateTime } from "@/common/utils/format";
import type { SchoolDetail } from "../../api/schools";

/* At the top of the page: the school is suspended, or due to be deleted */
export function LifecycleBanner({ school }: { school: SchoolDetail }) {
  if (school.deletion)
    return (
      <Alert tone="danger" title={`To be deleted on ${formatDate(school.deletion.dueAt)}`}>
        Confirmed by {school.deletion.requestedBy} on {formatDateTime(school.deletion.requestedAt)}. Until then the
        deletion can be cancelled below; after it, the school's databases, files and records are removed for good.
      </Alert>
    );
  if (school.status === "SUSPENDED")
    return (
      <Alert
        tone="warning"
        title={`Suspended${school.suspendedAt ? ` since ${formatDateTime(school.suspendedAt)}` : ""}`}
      >
        Its users are told "This school's access is suspended — contact your school office." Nothing is deleted.
        {school.suspensionReason && <> Reason: {school.suspensionReason}</>}
      </Alert>
    );
  return null;
}
