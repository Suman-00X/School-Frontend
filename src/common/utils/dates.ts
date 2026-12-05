/* Calendar arithmetic on school days ("YYYY-MM-DD") and months ("YYYY-MM"), in the device's
   calendar (never shifted by time zone). Display helpers are in ./format. */

const pad = (n: number) => String(n).padStart(2, "0");

/* "2026-10-19" plus `days` (negative goes back): "2026-10-20" */
export const addDays = (date: string, days: number) => {
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/* "2026-09-01" → "2026-09" */
export const monthOf = (date: string) => date.slice(0, 7);

/* "2026-10" + 1 → "2026-11" */
export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, (m || 1) - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
