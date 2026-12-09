import { X } from "lucide-react";
import { Button, ButtonLink, Card } from "@/common/ui";
import { formatNumber } from "@/common/utils/format";
import type { Invitation, SchoolDetail } from "../api/schools";
import { InvitationPanel } from "./InvitationPanel";

/* What onboarding hands to the school's page (navigation state, read once): the invitation */
export type Onboarded = { invitation: Invitation; email: string };

/* Shown once on a school's page right after it was onboarded (U8): where the invitation went,
   the plan, and a way to onboard the next school. A reload shows the page without it. */
export function OnboardedBanner({
  school,
  onboarded,
  onDismiss
}: {
  school: SchoolDetail;
  onboarded: Onboarded;
  onDismiss: () => void;
}) {
  const addOns = school.moduleStates.filter(m => !m.core && m.enabled);
  return (
    <Card
      title={`${school.name} is ready`}
      subtitle={
        <>
          {formatNumber(school.studentCount)} students ·{" "}
          {addOns.length ? addOns.map(m => m.label).join(", ") : "No add-on modules"}, plus the core modules.
        </>
      }
      actions={
        <>
          <ButtonLink to="/adminConsole/tenants/new" size="sm">
            Onboard another school
          </ButtonLink>
          <Button size="sm" variant="ghost" icon={<X />} aria-label="Dismiss" title="Dismiss" onClick={onDismiss} />
        </>
      }
    >
      <InvitationPanel invitation={onboarded.invitation} email={onboarded.email} />
    </Card>
  );
}
