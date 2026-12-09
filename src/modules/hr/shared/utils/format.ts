import { formatDate, plural } from "@/common/utils/format";
import { addMonths } from "@/common/utils/dates";

/* HR display helpers: months ("2026-09"), day counts, attendance statuses */

/* Months from `from` to `to` (inclusive), newest first */
export const monthRange = (from: string, to: string) => {
  const out: string[] = [];
  for (let m = to; m >= from; m = addMonths(m, -1)) out.push(m);
  return out;
};

/* 1 -> "1 day", 2.5 -> "2.5 days" */
export const dayCount = (days: number | null | undefined) => plural(Number(days ?? 0), "day");

/* An employee's line under their name: "EMP26-0004 · Librarian". U32: an account with no teacher
   or staff profile (the school's first administrator) has no employee code, so it says so
   instead of showing nothing. */
export const employeeLine = (code: string | null | undefined, ...rest: (string | null | undefined)[]) =>
  [code || "No employee code", ...rest].filter(Boolean).join(" · ");

export const firstOfMonth = (date: string) => `${date.slice(0, 7)}-01`;

export const ATTENDANCE_STATUSES = ["PRESENT", "ABSENT", "HALF_DAY", "LEAVE", "ON_DUTY"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

/* Statuses that can carry check-in / check-out times */
export const TIMED_STATUSES: AttendanceStatus[] = ["PRESENT", "HALF_DAY", "ON_DUTY"];

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  HALF_DAY: "Half day",
  LEAVE: "Leave",
  ON_DUTY: "On duty"
};

/* The one-key code shown on the grid's buttons, and the key that sets it */
export const ATTENDANCE_SHORT: Record<AttendanceStatus, { label: string; key: string }> = {
  PRESENT: { label: "P", key: "p" },
  ABSENT: { label: "A", key: "a" },
  HALF_DAY: { label: "½", key: "h" },
  LEAVE: { label: "L", key: "l" },
  ON_DUTY: { label: "OD", key: "o" }
};

export const CLOSURE_LABELS: Record<string, string> = {
  WEEKLY_OFF: "Weekly off",
  HOLIDAY: "Holiday",
  VACATION: "Vacation"
};

/* "19 Oct 2026" or "19 Oct 2026 – 23 Oct 2026" */
export const dateSpan = (from: string, to: string) =>
  from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
