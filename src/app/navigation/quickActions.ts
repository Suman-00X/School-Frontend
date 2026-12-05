import {
  BedDouble,
  BriefcaseBusiness,
  Bus,
  ClipboardList,
  FileUp,
  GraduationCap,
  HandCoins,
  IdCard,
  KeyRound,
  LibraryBig,
  LifeBuoy,
  Megaphone,
  MessageSquarePlus,
  Package,
  PenLine,
  UserPlus,
  Users,
  Wallet
} from "lucide-react";
import type { QuickAction } from "./types";

/* "Quick add" in the right panel: the create actions the person may use */
export const QUICK_ACTIONS: QuickAction[] = [
  { label: "Admit a student", to: "/users/students/new", icon: UserPlus, permissions: ["users.students.admit"] },
  { label: "New parent", to: "/users/parents/new", icon: Users, permissions: ["users.parents.create"] },
  { label: "New teacher", to: "/users/teachers/new", icon: GraduationCap, permissions: ["users.teachers.create"] },
  { label: "New staff member", to: "/users/staff/new", icon: BriefcaseBusiness, permissions: ["users.staff.create"] },
  {
    label: "Import from a file",
    to: "/administration/imports",
    icon: FileUp,
    permissions: ["administration.imports.run"]
  },
  {
    label: "New operator role",
    to: "/administration/access/operator-roles/new",
    icon: KeyRound,
    permissions: ["administration.access.manage"]
  },
  {
    label: "New announcement",
    to: "/communication/announcements?new=1",
    icon: Megaphone,
    permissions: ["communication.announcements.manage"]
  },
  {
    label: "Send a message",
    to: "/communication/messages/new",
    icon: MessageSquarePlus,
    permissions: ["communication.notifications.send"]
  },
  {
    label: "Assign a bus seat",
    to: "/transport/assignments?new=1",
    icon: Bus,
    permissions: ["transport.assignments.manage"]
  },
  {
    label: "Mark staff attendance",
    to: "/hr/staff-attendance",
    icon: IdCard,
    permissions: ["hr.staffAttendance.record"]
  },
  { label: "Run payroll", to: "/hr/payroll-runs?run=1", icon: Wallet, permissions: ["hr.payrollRuns.run"] },
  {
    label: "New fee structure",
    to: "/finance/fee-structures/new",
    icon: Wallet,
    permissions: ["finance.feeStructures.manage"]
  },
  { label: "Collect a payment", to: "/finance/counter", icon: HandCoins, permissions: ["finance.payments.collect"] },
  {
    label: "Allocate a bed",
    to: "/hostel/allocations?view=list&new=1",
    icon: BedDouble,
    permissions: ["hostel.allocations.manage"]
  },
  { label: "Issue a book", to: "/library/desk", icon: LibraryBig, permissions: ["library.loans.circulate"] },
  { label: "New exam", to: "/academics/exams?new=1", icon: ClipboardList, permissions: ["academics.exams.create"] },
  { label: "Enter marks", to: "/academics/marks", icon: PenLine, permissions: ["academics.marks.record"] },
  {
    label: "Record stock received",
    to: "/inventory/movements?new=RECEIPT",
    icon: Package,
    permissions: ["inventory.stock.move"]
  },
  { label: "Issue stock", to: "/inventory/movements?new=ISSUE", icon: Package, permissions: ["inventory.stock.move"] },
  {
    label: "Raise a ticket",
    to: "/helpdesk/my-tickets?raise=1",
    icon: LifeBuoy,
    permissions: ["helpdesk.tickets.raise"]
  }
];
