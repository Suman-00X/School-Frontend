import { useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { ButtonLink, Page } from "@/common/ui";
import { PORTAL_BASE, RaiserTicketView, raiserApi } from "@/modules/helpdesk";
import { usePortalStudent } from "../../shared/components/PortalLayout";

const rapi = raiserApi(PORTAL_BASE);

/* PO-16 · One ticket: the conversation with the school, reply while it is open, reopen within
   7 days of the resolution, rate it, or withdraw it */
export default function HelpdeskTicketPage() {
  const { ticketId = "" } = useParams();
  const { student } = usePortalStudent();
  return (
    <Page>
      <div style={{ minHeight: 34 }}>
        <ButtonLink to={`/me/students/${student.id}/helpdesk`} size="sm" variant="ghost" icon={<ChevronLeft />}>
          All tickets
        </ButtonLink>
      </div>
      <RaiserTicketView rapi={rapi} ticketId={ticketId} />
    </Page>
  );
}
