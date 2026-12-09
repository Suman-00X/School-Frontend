import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* Types generated from the API's OpenAPI document (npm run api:types) */
export type MyAttendance = Schemas["MyStaffAttendance"];
export type StaffAttendanceStatus = MyAttendance["days"][number]["status"];

export type MyLeaveBalances = Schemas["LeaveBalances"];
export type LeaveBalance = MyLeaveBalances["balances"][number];

export type LeaveRequest = Schemas["LeaveRequest"];
export type LeaveStatus = LeaveRequest["status"];

export type LeaveType = Schemas["LeaveType"];

export type PayLine = Schemas["PayLine"];
/* The employee's own payslips, with their run */
export type Payslip = Schemas["PayslipWithRun"];

export const MY_ATTENDANCE_PATH = "/hr/me/attendance";
export const MY_BALANCES_PATH = "/hr/me/leave-balances";
export const MY_LEAVE_PATH = "/hr/me/leave-requests";
export const LEAVE_TYPES_PATH = "/hr/leave-types";
export const MY_PAYSLIPS_PATH = "/hr/me/payslips";

export type LeaveInput = ApiBody<"/hr/leave-requests", "post">;
export const applyLeave = (body: LeaveInput) => api.post<LeaveRequest>("/hr/leave-requests", body);
export const cancelLeave = ({
  id,
  reason
}: ApiBody<"/hr/leave-requests/{requestId}/cancellation", "post"> & { id: string }) =>
  api.post<LeaveRequest>(`/hr/leave-requests/${segment(id)}/cancellation`, reason ? { reason } : {});

export const downloadPayslip = (id: string) =>
  api.download(`${MY_PAYSLIPS_PATH}/${segment(id)}/pdf`, undefined, "payslip.pdf");

export const STAFF_STATUS_LABELS: Record<StaffAttendanceStatus, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  HALF_DAY: "Half day",
  LEAVE: "On leave",
  ON_DUTY: "On duty"
};
export const STAFF_STATUS_TONES = {
  PRESENT: "success",
  ABSENT: "danger",
  HALF_DAY: "warning",
  LEAVE: "info",
  ON_DUTY: "primary"
} as const;
/* Codes on a phone's calendar (the HR register's: P, A, ½, L, OD) */
export const STAFF_STATUS_SHORT = { PRESENT: "P", ABSENT: "A", HALF_DAY: "½", LEAVE: "L", ON_DUTY: "OD" } as const;
export const LEAVE_STATUS_TONES = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral"
} as const;
