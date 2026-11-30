import { Badge, PersonCell, roleLabel } from "@/common/ui";
import { personName } from "../../shared/api/helpdesk";
import "../../shared/components/helpdesk.css";
import type { StaffTicket } from "../api/queue";

/* SLA disabled (D-89): DueCell (due / overdue / paused) is gone with the SLA */

export function RaiserCell({ t }: { t: StaffTicket }) {
  if (t.isAnonymous) return <Badge tone="info">Anonymous</Badge>;
  return <PersonCell name={personName(t.raiser) || "—"} sub={roleLabel(t.raiser?.role)} />;
}
