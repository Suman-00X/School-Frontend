import { Card, Page, PageHeader } from "@/common/ui";
import { AuditTrail } from "../components/AuditTrail";

/* PL-05. The platform audit trail: every console sign-in (and failed attempt), every change to
   a school and every system admin change, with who, from where and when. Append-only. */
export default function AuditLogPage() {
  return (
    <Page>
      <PageHeader
        title="Audit trail"
        subtitle="Every sign-in to the console and every change to a school, with who made it, from where and when. Entries cannot be changed or removed."
      />
      <Card>
        <AuditTrail limit={50} />
      </Card>
    </Page>
  );
}
