import { enumLabel } from "@/common/utils/format";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  PRINCIPAL: "Principal",
  ACCOUNTANT: "Accountant",
  STAFF: "Office staff",
  TEACHER: "Teacher",
  STUDENT: "Student",
  PARENT: "Parent",
  HR_MANAGER: "HR manager",
  LIBRARIAN: "Librarian",
  TRANSPORT_MANAGER: "Transport manager",
  HOSTEL_MANAGER: "Hostel manager",
  INVENTORY_MANAGER: "Inventory manager",
  HELPDESK_MANAGER: "Helpdesk manager"
};

export const roleLabel = (role: string | null | undefined) => (role ? (ROLE_LABELS[role] ?? enumLabel(role)) : "");
