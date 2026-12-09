import { api, type Role, segment } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* The roles a staff account can have (users/staff); the role is fixed once created */
export const STAFF_ROLES = [
  "ADMIN",
  "PRINCIPAL",
  "ACCOUNTANT",
  "STAFF",
  "LIBRARIAN",
  "TRANSPORT_MANAGER",
  "HOSTEL_MANAGER",
  "HR_MANAGER",
  "INVENTORY_MANAGER",
  "HELPDESK_MANAGER"
] as const satisfies readonly Role[];

export type StaffRole = (typeof STAFF_ROLES)[number];

/* Accounts only an administrator adds, edits or deactivates; the HR manager keeps the rest
   (owner decision 2026-12-05) */
export const ADMIN_KEPT_ROLES: readonly string[] = ["ADMIN", "PRINCIPAL", "HR_MANAGER"];
export const mayKeepStaff = (myRole: string | undefined, role: string | undefined) =>
  myRole === "ADMIN" || !ADMIN_KEPT_ROLES.includes(role ?? "");

export const STAFF_ROLE_INFO: Record<StaffRole, { label: string; description: string }> = {
  ADMIN: { label: "Administrator", description: "Full access to every module, school settings and user accounts." },
  PRINCIPAL: { label: "Principal", description: "Runs academics, manages teachers and reads most records." },
  ACCOUNTANT: { label: "Accountant", description: "Fees, invoices, payments, refunds and the ledger." },
  STAFF: { label: "Office staff", description: "Front office: admissions, parents, enrollments and documents." },
  LIBRARIAN: { label: "Owner of Library", description: "Runs the library and decides who helps there (Librarian)." },
  TRANSPORT_MANAGER: {
    label: "Owner of Transport",
    description: "Runs vehicles, routes and seats, and who helps (Transport manager)."
  },
  HOSTEL_MANAGER: {
    label: "Owner of Hostel",
    description: "Runs hostels, rooms and allocations, and who helps (Hostel manager)."
  },
  HR_MANAGER: {
    label: "Owner of HR",
    description: "Runs leave, staff attendance and payroll, and who helps (HR manager)."
  },
  INVENTORY_MANAGER: {
    label: "Owner of Inventory",
    description: "Runs items, vendors and stock, and who helps (Inventory manager)."
  },
  HELPDESK_MANAGER: {
    label: "Owner of Helpdesk",
    description:
      "Runs the helpdesk: every ticket, categories' handlers, FAQs and reports, and who helps (Helpdesk manager)."
  }
};

/* A staff member with the account summary (`user`) */
export type StaffMember = Schemas["StaffMember"];
/* What an edit answers: the profile without `user` (callers refetch) */
export type StaffProfile = Schemas["StaffProfile"];

export type NewStaffBody = ApiBody<"/users/staff", "post">;
export type StaffProfileBody = ApiBody<"/users/staff/{staffId}", "patch">;

export const STAFF_PROFILE_KEYS = ["designation", "department"];

export const deactivateStaffMember = (staffId: string) => api.delete<null>(`/users/staff/${segment(staffId)}`);

export const useStaffMember = (staffId: string | undefined) =>
  useApiGet<StaffMember>(staffId ? `/users/staff/${segment(staffId)}` : null);

export const createStaffMember = (body: NewStaffBody) => api.post<StaffMember>("/users/staff", body);

export const updateStaffMember = (staffId: string, body: StaffProfileBody, version?: string) =>
  api.patch<StaffProfile>(`/users/staff/${segment(staffId)}`, body, { version });
