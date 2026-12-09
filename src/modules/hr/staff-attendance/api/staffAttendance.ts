import { api } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const STAFF_ATTENDANCE_PATH = "/hr/staff-attendance";

/* Types generated from the API's OpenAPI document (npm run api:types) */
export type StatusCounts = Schemas["StaffAttendanceCounts"];

/* An employee's mark for the day (fields null when unmarked; times "09:15:00"; leaveRequestId
   set when an approved leave wrote the mark). closure: why the school is shut that day, or null;
   payrollFinalized: the month's payroll is finalized, its marks can no longer change */
export type Register = Schemas["StaffAttendanceRegister"];
export type RegisterRow = Register["employees"][number];

export type RecordInput = ApiBody<"/hr/staff-attendance", "post">;
export type MarkInput = RecordInput["records"][number];

export type RecordResult = Schemas["StaffAttendanceRecorded"];

/* daysPresent: PRESENT + ON_DUTY + half of HALF_DAY */
export type Summary = Schemas["StaffAttendanceSummary"];
export type SummaryRow = Summary["employees"][number];

export const recordAttendance = (body: RecordInput) => api.post<RecordResult>(STAFF_ATTENDANCE_PATH, body);
