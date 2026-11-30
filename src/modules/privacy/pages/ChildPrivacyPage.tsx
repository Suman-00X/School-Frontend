import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { useAuth } from "@/common/auth";
import { Button, PageHeader } from "@/common/ui";
import { usePortalStudent } from "@/modules/portal/shared/components/PortalLayout";
import { childDataPath } from "../api/privacy";
import { ChildConsents } from "../components/ChildConsents";
import { HeldData } from "../components/HeldData";
import { PrivacyRequestDrawer } from "../components/PrivacyRequestDrawer";

/* PO-17 (AUD-034, AUD-122): a child's consents, the data the school holds about the child, and a
   correction or other privacy request about them */
export default function ChildPrivacyPage() {
  const { student, readOnly } = usePortalStudent();
  const { can } = useAuth();
  const [requesting, setRequesting] = useState(false);
  return (
    <div className="stack">
      <PageHeader
        title="Privacy"
        actions={
          can("portal.privacy.request") && (
            <Button variant="primary" icon={<MessageSquarePlus />} onClick={() => setRequesting(true)}>
              Request a correction
            </Button>
          )
        }
      />
      <ChildConsents studentId={student.id} readOnly={readOnly} />
      {can("portal.privacy.readChildData") && (
        <HeldData
          path={childDataPath(student.id)}
          fileName={`data-${student.studentCode}`}
          title={`The data the school holds about ${student.firstName}`}
        />
      )}
      {requesting && <PrivacyRequestDrawer studentId={student.id} onClose={() => setRequesting(false)} />}
    </div>
  );
}
