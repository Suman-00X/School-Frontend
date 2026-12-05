import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "@/common/auth";
import { Button, Page, PageHeader, Tabs, useTabParam } from "@/common/ui";
import { FaqBrowser, MyTicketsList, PORTAL_BASE, RaiseTicketDrawer, raiserApi } from "@/modules/helpdesk";
import { usePortalStudent } from "../../shared/hooks/usePortalStudent";
import { studentFullName } from "../../shared/api/students";

const rapi = raiserApi(PORTAL_BASE);

/* PO-16 · Helpdesk: queries, requests, complaints and grievances the signed-in student or parent
   raised, with the school's replies. Every ticket of theirs shows whichever child is picked; a
   parent's new ticket is about the picked child unless they choose another (or stay anonymous).
   Tickets are not tied to the academic year. The FAQs tab: the published FAQs for students or
   parents (HD-08's reader view). */
export default function HelpdeskPage() {
  const { me } = useAuth();
  const { student, students } = usePortalStudent();
  const navigate = useNavigate();
  const [raising, setRaising] = useState(false);
  const parent = me?.role === "PARENT";
  const base = `/me/students/${student.id}/helpdesk`;
  const tabs = [
    { id: "tickets", label: "My tickets" },
    { id: "faqs", label: "FAQs" }
  ];
  const [tab, setTab] = useTabParam(tabs);

  const raise = (
    <Button variant="primary" icon={<Plus />} onClick={() => setRaising(true)}>
      Raise ticket
    </Button>
  );
  return (
    <Page>
      <PageHeader title="Helpdesk" subtitle="Ask the school, make a request or raise a complaint" actions={raise} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === "faqs" ? (
        <FaqBrowser rapi={rapi} emptyAction={raise} />
      ) : (
        <MyTicketsList rapi={rapi} showStudent={parent} onOpen={t => navigate(`${base}/${t.id}`)} emptyAction={raise} />
      )}
      <RaiseTicketDrawer
        rapi={rapi}
        open={raising}
        onClose={() => setRaising(false)}
        students={
          parent
            ? students.map(s => ({ value: s.id, label: studentFullName(s), description: s.current?.section }))
            : null
        }
        defaultStudentId={parent ? student.id : undefined}
        onRaised={t => navigate(`${base}/${t.id}`)}
      />
    </Page>
  );
}
