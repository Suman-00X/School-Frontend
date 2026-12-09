import { MailCheck, MailWarning } from "lucide-react";
import { Alert } from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import type { Invitation } from "../api/schools";

/* Where the administrator's set-password link went. The link itself goes only to the
   administrator's own email (an SMS, when they have a mobile number, says so): the console
   never sees it. */
export function InvitationPanel({ invitation, email }: { invitation: Invitation; email: string }) {
  const sms = invitation.sentTo.sms ? " An SMS tells them to check their email." : "";
  return invitation.sent ? (
    <Alert
      tone="success"
      title={
        <span className="inline-icon">
          <MailCheck size={15} /> Invitation sent
        </span>
      }
    >
      {email} has been emailed a link to set a password. It works once and expires on{" "}
      {formatDateTime(invitation.expiresAt)}.{sms}
    </Alert>
  ) : (
    <Alert
      tone="warning"
      title={
        <span className="inline-icon">
          <MailWarning size={15} /> The invitation could not be sent
        </span>
      }
    >
      {invitation.emailProblem === "NOT_SET_UP"
        ? "Email is not set up on the platform yet, so no email can go out. Send a new link once it is."
        : "Check the administrator's email address, then send a new link."}
    </Alert>
  );
}
