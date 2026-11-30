import { useParams } from "react-router-dom";
import { DrillHeader } from "@/common/layout/ShellHeader";
import { Page } from "@/common/ui";
import { EMPLOYEE_BASE, raiserApi } from "../../shared/api/helpdesk";
import { RaiserTicketView } from "../../shared/components/RaiserTicketView";

const rapi = raiserApi(EMPLOYEE_BASE);

/* HD-02 · One of my tickets: the conversation, reply, reopen, rate, withdraw */
export default function MyTicketPage() {
  const { ticketId = "" } = useParams();
  return (
    <Page>
      <DrillHeader back="/helpdesk/my-tickets" backLabel="Back to my tickets" title="My ticket" />
      <RaiserTicketView rapi={rapi} ticketId={ticketId} />
    </Page>
  );
}
