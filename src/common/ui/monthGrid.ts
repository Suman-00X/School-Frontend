/* Six-week month grid ranges for MonthCalendar and the pages that fetch what it shows */

const pad = (n: number) => String(n).padStart(2, "0");

export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parseMonth = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, (mo || 1) - 1, 1);
};

/* The six-week grid's first and last day, for fetching what it shows */
export function monthGridRange(month: string, weekStartsOn: 0 | 1 = 0) {
  const first = parseMonth(month);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 41);
  return { from: iso(start), to: iso(end) };
}

/* The month's own first and last day */
export function monthRange(month: string) {
  const first = parseMonth(month);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  return { from: iso(first), to: iso(last) };
}
