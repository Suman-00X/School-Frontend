import { MailCheck, MailWarning } from "lucide-react";
import { Alert } from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import type { Invitation } from "../api/schools";

/* Where the administrator's set-password link went. The link itself goes only to the
   administrator's own email and phone: the console never sees it. */
export function InvitationPanel({ invitation, email }: { invitation: Invitation; email: string }) {
  const where = [invitation.sentTo.email && "email", invitation.sentTo.sms && "SMS"].filter(Boolean).join(" and ");
  return invitation.sent ? (
    <Alert tone="success" title={<span className="inline-icon"><MailCheck size={15} /> Invitation sent</span>}>
      {email} has been sent a link to set a password by {where}. It works once and expires on {formatDateTime(invitation.expiresAt)}.
    </Alert>
  ) : (
    <Alert tone="warning" title={<span className="inline-icon"><MailWarning size={15} /> The invitation could not be sent</span>}>
      Check the administrator's email address and phone number, then send a new link.
    </Alert>
  );
}
