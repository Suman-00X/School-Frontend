import { api, segment } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import { formatDate, fullName, plural } from "@/common/utils/format";
import type { ApiBody, Schemas } from "@/common/api/contract";
import { sectionTitle } from "../../shared/utils/sectionTitle";

/* GET /academics/student-leaves (header's year) and the portal's /me/students/:id/leave-requests:
   leave a parent asked for their child, decided by the class teacher */
export type StudentLeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
export type StudentLeaveSession = "FULL_DAY" | "FORENOON" | "AFTERNOON";

/* canDecide: the staff API; canCancel: the portal's */
export type StudentLeave = Omit<Schemas["StudentLeave"], "canDecide"> & { canDecide?: boolean; canCancel?: boolean };

/* GET …/on-leave: a section's students with a pending or approved leave on a date */
export type OnLeave = Schemas["StudentOnLeave"];

export const STUDENT_LEAVES_PATH = "/academics/student-leaves";
export const ON_LEAVE_PATH = `${STUDENT_LEAVES_PATH}/on-leave`;

export const LEAVE_REASONS = [
  { value: "ILLNESS", label: "Illness" },
  { value: "MEDICAL", label: "Doctor or hospital visit" },
  { value: "FAMILY", label: "Family function or emergency" },
  { value: "TRAVEL", label: "Travel / out of station" },
  { value: "RELIGIOUS", label: "Festival or religious occasion" },
  { value: "EVENT", label: "Competition or event outside school" },
  { value: "OTHER", label: "Other" }
];

export const reasonLabel = (key: string) => LEAVE_REASONS.find(r => r.value === key)?.label ?? key;

export const SESSION_LABELS: Record<StudentLeaveSession, string> = {
  FULL_DAY: "Full day",
  FORENOON: "Forenoon",
  AFTERNOON: "Afternoon"
};

export const LEAVE_STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending", description: "Waiting for a decision" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled", description: "Withdrawn by the family" },
  { value: "ALL", label: "All requests" }
];

/* "12 Nov 2026", "12 Nov 2026 (forenoon)" or "12 Nov 2026 – 14 Nov 2026" */
export const leaveDates = (l: Pick<StudentLeave, "fromDate" | "toDate" | "session">) =>
  l.fromDate === l.toDate
    ? `${formatDate(l.fromDate)}${l.session === "FULL_DAY" ? "" : ` (${SESSION_LABELS[l.session].toLowerCase()})`}`
    : `${formatDate(l.fromDate)} – ${formatDate(l.toDate)}`;

/* "1 day", "½ day", "3 days" */
export const leaveDays = (days: number) => (days === 0.5 ? "½ day" : plural(days, "day"));

export const studentName = (l: StudentLeave) => (l.student?.user ? fullName(l.student.user) : "Student");
export const sectionName = (l: StudentLeave) => (l.section ? sectionTitle(l.section) : "—");

export const decideLeave = ({
  id,
  decision,
  note
}: ApiBody<"/academics/student-leaves/{requestId}/decision", "post"> & { id: string }) =>
  api.post<StudentLeave>(`${STUDENT_LEAVES_PATH}/${segment(id)}/decision`, { decision, ...(note && { note }) });

/* Students on leave in a section on a date, for the register */
export const useOnLeave = (sectionId: string, date: string, enabled = true) =>
  useApiGet<OnLeave[]>(ON_LEAVE_PATH, { sectionId, date }, { enabled: enabled && !!sectionId && !!date });
