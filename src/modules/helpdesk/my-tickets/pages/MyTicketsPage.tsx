import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button, Page, PageIntro } from "@/common/ui";
import { EMPLOYEE_BASE, raiserApi } from "../../shared/api/helpdesk";
import { MyTicketsList } from "../../shared/components/MyTicketsList";
import { RaiseTicketDrawer } from "../../shared/components/RaiseTicketDrawer";

const rapi = raiserApi(EMPLOYEE_BASE);

/* HD-01 · My tickets: what the signed-in employee raised (HR, payroll, facilities, the portal…),
   and Raise ticket. Students and parents have the same in the portal (PO-16). */
export default function MyTicketsPage() {
  const navigate = useNavigate();
  const [raising, setRaising] = useState(false);
  /* ?raise=1 (the shortcut panel's "Raise a ticket") opens the drawer */
  const [search, setSearch] = useSearchParams();
  const fromShortcut = search.get("raise") === "1";
  const closeRaise = () => {
    setRaising(false);
    if (fromShortcut)
      setSearch(
        prev => {
          const next = new URLSearchParams(prev);
          next.delete("raise");
          return next;
        },
        { replace: true }
      );
  };
  const raise = (
    <Button variant="primary" icon={<Plus />} onClick={() => setRaising(true)}>
      Raise ticket
    </Button>
  );
  return (
    <Page>
      <PageIntro actions={raise}>
        Questions, requests, complaints and grievances you raised, and the school's replies.
      </PageIntro>
      <MyTicketsList rapi={rapi} onOpen={t => navigate(`/helpdesk/my-tickets/${t.id}`)} emptyAction={raise} />
      <RaiseTicketDrawer
        rapi={rapi}
        studentSearch
        open={raising || fromShortcut}
        onClose={closeRaise}
        onRaised={t => navigate(`/helpdesk/my-tickets/${t.id}`)}
      />
    </Page>
  );
}
