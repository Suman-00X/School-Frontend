import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  BellRing,
  CalendarClock,
  ClipboardX,
  FileBadge,
  FileUp,
  Gauge,
  GraduationCap,
  LifeBuoy,
  Megaphone,
  MessageSquare,
  Receipt,
  RotateCcw,
  TrendingDown,
  UserX
} from "lucide-react";
import type { Notification, NotificationType } from "../api/notifications";

export const TYPE_META: Record<NotificationType, { label: string; icon: LucideIcon }> = {
  ANNOUNCEMENT: { label: "Announcement", icon: Megaphone },
  MESSAGE: { label: "Message", icon: MessageSquare },
  ATTENDANCE_ABSENT: { label: "Absence", icon: UserX },
  ATTENDANCE_MISSED: { label: "Register not taken", icon: ClipboardX },
  ATTENDANCE_LOW: { label: "Low attendance", icon: TrendingDown },
  RESULTS_PUBLISHED: { label: "Results published", icon: GraduationCap },
  ADMIT_CARD_ISSUED: { label: "Admit card issued", icon: FileBadge },
  INVOICE_ISSUED: { label: "Invoice issued", icon: Receipt },
  PAYMENT_RECEIVED: { label: "Payment received", icon: Banknote },
  REFUND_PROCESSED: { label: "Refund paid", icon: RotateCcw },
  REFUND_REQUESTED: { label: "Refund to approve", icon: RotateCcw },
  REFUND_APPROVED: { label: "Refund approved", icon: RotateCcw },
  REFUND_REJECTED: { label: "Refund rejected", icon: RotateCcw },
  PAYMENT_REVIEW: { label: "Payment to review", icon: Banknote },
  FEE_REMINDER: { label: "Fee reminder", icon: BellRing },
  IMPORT_COMPLETED: { label: "Import finished", icon: FileUp },
  SUBSTITUTION: { label: "Lesson to cover", icon: CalendarClock },
  HELPDESK: { label: "Helpdesk", icon: LifeBuoy },
  MESSAGING_LIMIT: { label: "Message limit reached", icon: Gauge }
};

const FAMILY: NotificationType[] = [
  "ANNOUNCEMENT",
  "MESSAGE",
  "ATTENDANCE_ABSENT",
  "ATTENDANCE_LOW",
  "RESULTS_PUBLISHED",
  "ADMIT_CARD_ISSUED",
  "INVOICE_ISSUED",
  "PAYMENT_RECEIVED",
  "REFUND_PROCESSED",
  "FEE_REMINDER",
  "HELPDESK"
];
const TEACHER: NotificationType[] = [
  "ANNOUNCEMENT",
  "MESSAGE",
  "ATTENDANCE_MISSED",
  "ATTENDANCE_LOW",
  "SUBSTITUTION",
  "HELPDESK"
];
const STAFF: NotificationType[] = [
  "ANNOUNCEMENT",
  "MESSAGE",
  "ATTENDANCE_MISSED",
  "REFUND_REQUESTED",
  "REFUND_APPROVED",
  "REFUND_REJECTED",
  "PAYMENT_REVIEW",
  "IMPORT_COMPLETED",
  "HELPDESK",
  "MESSAGING_LIMIT"
];

/* The types a person of this role can receive (for the type filter) */
export const typesForRole = (role: string | undefined): NotificationType[] =>
  role === "STUDENT" || role === "PARENT" ? FAMILY : role === "TEACHER" ? TEACHER : STAFF;

const str = (v: unknown) => (typeof v === "string" && v ? v : null);

/* Where a notification leads, when the person can open that page; null opens the detail drawer.
   Staff go to the finance record, else the student's profile. Families go to the child's portal page
   (/me/school/… opens the child last viewed when the notification names none). */
export function notificationTarget(n: Notification, can: (key: string) => boolean): string | null {
  /* The API leaves data out when a notification links nothing */
  const data = n.data ?? {};
  const studentId = str(data.studentId);
  const invoiceId = str(data.invoiceId);
  const paymentId = str(data.paymentId);
  const refundId = str(data.refundId);
  const portal = (page: string, permission = "portal.learning.students") =>
    can(permission) ? (studentId ? `/me/students/${studentId}/${page}` : `/me/school/${page}`) : null;
  const familyFees =
    invoiceId && studentId && can("portal.fees.read")
      ? `/me/students/${studentId}/fees/invoices/${invoiceId}`
      : portal("fees", "portal.fees.read");
  const studentFees =
    studentId && can("users.students.read") && can("finance.invoices.read")
      ? `/users/students/${studentId}?tab=fees`
      : familyFees;
  switch (n.type) {
    case "IMPORT_COMPLETED": {
      const importId = str(data.importId);
      return importId && can("administration.imports.read") ? `/administration/imports/${importId}` : null;
    }
    case "ATTENDANCE_MISSED":
      return can("academics.attendance.readMissingRegisters") ? "/academics/attendance/missing-registers" : null;
    case "INVOICE_ISSUED":
    case "FEE_REMINDER":
      return invoiceId && can("finance.invoices.read") ? `/finance/invoices/${invoiceId}` : studentFees;
    case "PAYMENT_RECEIVED":
    case "PAYMENT_REVIEW":
      return paymentId && can("finance.payments.read") ? `/finance/payments/${paymentId}` : studentFees;
    case "REFUND_PROCESSED":
    case "REFUND_REQUESTED":
    case "REFUND_APPROVED":
    case "REFUND_REJECTED":
      return refundId && can("finance.payments.read") ? `/finance/refunds/${refundId}` : studentFees;
    case "ATTENDANCE_ABSENT":
      return studentId && can("users.students.read") && can("academics.attendance.read")
        ? `/users/students/${studentId}?tab=attendance`
        : portal("attendance");
    /* Parents: the child's attendance; class teachers: the list on their home page */
    case "ATTENDANCE_LOW":
      return portal("attendance") ?? "/";
    case "RESULTS_PUBLISHED":
      return portal("results");
    case "ADMIT_CARD_ISSUED":
      return portal("admit-cards");
    /* The lessons to cover are on the home page */
    case "SUBSTITUTION":
      return "/";
    /* The raiser's own ticket (portal or My tickets), else the handler's ticket page */
    case "HELPDESK": {
      const ticketId = str(data.ticketId);
      if (!ticketId) return null;
      if (data.raisedByMe)
        return can("portal.helpdesk.raise")
          ? `/me/school/helpdesk/${ticketId}`
          : can("helpdesk.tickets.raise")
            ? `/helpdesk/my-tickets/${ticketId}`
            : null;
      return can("helpdesk.tickets.handle") ? `/helpdesk/tickets/${ticketId}` : null;
    }
    /* The month's usage against the platform's limits */
    case "MESSAGING_LIMIT":
      return can("communication.messaging.read") ? "/communication/messaging/usage" : null;
    /* Behaviour remarks come as messages naming the remark */
    case "MESSAGE":
      return str(data.remarkId) ? portal("behaviour", "portal.behaviour.read") : null;
    default:
      return null;
  }
}
