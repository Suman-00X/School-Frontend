import { useQuery } from "@tanstack/react-query";
import { api } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";
import type { GridChoice } from "@/common/ui";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* The school's attendance mode (D-66, D-71): the same for every class, changing from a date on */
export type AttendanceMode = AttendancePolicy["mode"];
/* What one register covers */
export type RegisterKind = RegisterInfo["kind"];
export type AttendanceStatus = RecordInput["records"][number]["status"];

export const MODE_TEXT: Record<AttendanceMode, string> = {
  DAILY: "once a day",
  TWO_SESSIONS: "twice a day (forenoon and afternoon)",
  PERIOD_WISE: "period by period"
};

export const STATUS_CHOICES: GridChoice[] = [
  { value: "PRESENT", label: "Present", short: "P", key: "p", tone: "success" },
  { value: "ABSENT", label: "Absent", short: "A", key: "a", tone: "danger" },
  { value: "LATE", label: "Late", short: "L", key: "l", tone: "warning" },
  { value: "HALF_DAY", label: "Half day", short: "H", key: "h", tone: "info" },
  { value: "EXCUSED", label: "Excused", short: "E", key: "e", tone: "neutral" }
];
export const STATUS_LABELS = Object.fromEntries(STATUS_CHOICES.map(c => [c.value, c.label])) as Record<AttendanceStatus, string>;

/* GET /academics/attendance/policy */
export type AttendancePolicy = Schemas["AttendancePolicy"];

/* markedByName, byName: the person's display name (null when the account is gone) */
export type FreeMark = Schemas["AttendanceFreeMark"];
export type LockOverride = Schemas["AttendanceLockOverride"];

/* One register of a section's day ("DAY", "FN", "AN", "P1" …); version (null: not taken) is sent
   back as RecordInput.version */
export type RegisterInfo = Schemas["AttendanceRegisterSlot"];

/* GET /academics/attendance/register: one register (with kind, or in DAILY mode) or the whole day */
export type RegisterDay = Schemas["AttendanceRegister"];

/* version: the register's version as opened (null: it was not taken): a 409 VERSION_CONFLICT
   refuses the save when someone else saved the register since */
export type RecordInput = ApiBody<"/academics/attendance", "post">;
export type RecordResult = Schemas["AttendanceRecorded"];

/* GET /academics/attendance/summary */
export type SectionSummary = Schemas["AttendanceSummary"];

/* GET /academics/attendance/students/:studentId */
export type StudentAttendance = Schemas["StudentAttendance"];

/* GET /academics/attendance/cover and /cover/:sectionId */
export type CoverSections = Schemas["AttendanceCoverSections"];
export type CoverSection = Schemas["AttendanceCoverSection"];

/* GET /academics/attendance/free-periods */
export type FreePeriod = Schemas["AttendanceFreePeriod"];

/* GET /academics/attendance/missing-registers (a register's `locked`: past the edit window, taking
   it now needs an override role and a reason) */
export type MissingRegister = Schemas["MissingRegister"];
export type MissingRegisters = Schemas["MissingRegisters"];

/* GET /academics/calendar/working-days */
export type WorkingDays = { from: string; to: string; workingDays: string[]; closedDays: { date: string; reason: string; title?: string }[] };

export const ATTENDANCE_PATH = "/academics/attendance";
export const REGISTER_PATH = "/academics/attendance/register";
export const POLICY_PATH = "/academics/attendance/policy";
export const FREE_PERIODS_PATH = "/academics/attendance/free-periods";
export const ATTENDANCE_INVALIDATE = ["/academics/attendance"];

export const recordAttendance = (body: RecordInput) => api.post<RecordResult>(ATTENDANCE_PATH, body);
export const markFree = (body: ApiBody<"/academics/attendance/free-periods", "post">) =>
  api.post<FreePeriod>(FREE_PERIODS_PATH, body);
export const removeFree = ({ id, overrideReason }: ApiQuery<"/academics/attendance/free-periods/{freePeriodId}", "delete"> & { id: string }) =>
  api.delete<FreePeriod>(`${FREE_PERIODS_PATH}/${id}`, { query: { overrideReason } });

/* DELETE /register/students/:studentId: one student's mark out of a register (the same
   rules as taking it); the register goes with its last mark */
export type RemoveMarkInput = ApiQuery<"/academics/attendance/register/students/{studentId}", "delete"> & { studentId: string };
export type RemovedMark = Schemas["AttendanceMarkRemoved"];
export const removeMark = ({ studentId, ...query }: RemoveMarkInput) =>
  api.delete<RemovedMark>(`${REGISTER_PATH}/students/${studentId}`, { query });

/* "DAY", "FN", "AN", "P3" */
export const registerKey = (kind: RegisterKind, periodNumber = 0) =>
  kind === "PERIOD" ? `P${periodNumber}` : ({ DAY: "DAY", FORENOON: "FN", AFTERNOON: "AN" } as const)[kind];

export const parseRegisterKey = (key: string): { kind: RegisterKind; periodNumber: number } | null => {
  if (key === "DAY") return { kind: "DAY", periodNumber: 0 };
  if (key === "FN") return { kind: "FORENOON", periodNumber: 0 };
  if (key === "AN") return { kind: "AFTERNOON", periodNumber: 0 };
  const m = /^P(\d{1,2})$/.exec(key);
  return m ? { kind: "PERIOD", periodNumber: Number(m[1]) } : null;
};

/* YYYY-MM-DD arithmetic in the school's calendar (no time zone shifts) */
export const addDays = (date: string, days: number) => {
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const weekdayName = (date: string) => new Date(date + "T00:00:00").toLocaleDateString(undefined, { weekday: "long" });

/* The policy: everyone who reads attendance may read it */
export function useAttendancePolicy() {
  const { can } = useAuth();
  return useQuery({
    queryKey: [POLICY_PATH],
    enabled: can("academics.attendance.read"),
    staleTime: 60_000,
    queryFn: async () => (await api.get<AttendancePolicy>(POLICY_PATH)).data
  });
}

/* Locks follow the policy: a register can be changed until editWindowDays after its date,
   then only by the policy's override roles, with a reason */
export function useLockRules() {
  const { me } = useAuth();
  const policy = useAttendancePolicy();
  const role = me?.role ?? "";
  return {
    policy: policy.data,
    canOverride: !!policy.data?.overrideRoles.includes(role),
    editableUntil: (date: string) => (policy.data ? addDays(date, policy.data.editWindowDays) : null),
    isLocked: (date: string, today: string) => (policy.data ? addDays(date, policy.data.editWindowDays) < today : false)
  };
}

/* Working days around a date, to step over closed days and say why a day is closed */
export function useWorkingDays(from: string, to: string, enabled = true) {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["/academics/calendar/working-days", { from, to }],
    enabled: enabled && can("academics.calendar.read") && !!from && !!to,
    staleTime: 5 * 60_000,
    queryFn: async () => (await api.get<WorkingDays>("/academics/calendar/working-days", { from, to })).data
  });
}

export const CLOSURE_TEXT: Record<string, string> = {
  WEEKLY_OFF: "a weekly off day",
  HOLIDAY: "a holiday",
  VACATION: "a vacation day",
  OUTSIDE_ACADEMIC_YEAR: "outside the academic year"
};

/* ---- Low attendance (D-85): students under the school's threshold for the year so far ---- */

/* Only sections with someone below, the teacher's own (class teacher) sections first; a section's
   role is null for school-wide roles */
export type LowAttendance = Schemas["LowAttendance"];
/* countedDays: days the student was marked (untaken registers are left out) */
export type LowAttendanceStudent = LowAttendance["sections"][number]["students"][number];
/* Full days (or periods, in a period-wise year) in a row that bring the student back to the threshold */
export type ToRecover = LowAttendanceStudent["toRecover"];

export const LOW_ATTENDANCE_PATH = "/academics/attendance/low-attendance";

export const recoverText = (r: ToRecover) =>
  r ? `${r.count} ${r.unit === "PERIODS" ? "period" : "school day"}${r.count === 1 ? "" : "s"}` : null;
