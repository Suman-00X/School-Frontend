import { useEffect, useState } from "react";

/* The current time, refreshed every minute (for "now" highlights) */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/* The API's weekday (1 = Monday … 7 or 0 = Sunday) is today? */
export const isWeekdayToday = (weekday: number, now = new Date()) => weekday % 7 === now.getDay();

/* "2026-08" → "August 2026" */
export const monthName = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
};

/* Temporary re-export for pages not yet switched to "@/common/utils/format" (remove with the last importer) */
export { ordinal } from "@/common/utils/format";

/* A date-only value is before today (device calendar) */
export const isPast = (date: string, today: string) => date < today;
