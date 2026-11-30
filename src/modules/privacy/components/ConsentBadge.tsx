import { Badge } from "@/common/ui";
import { CONSENT_STATUS, type ConsentStatus } from "../api/privacy";

export function ConsentBadge({ status }: { status: ConsentStatus }) {
  const s = CONSENT_STATUS[status] ?? CONSENT_STATUS.NOT_RECORDED;
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
