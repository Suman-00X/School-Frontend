/* Display helpers. Dates from the API are "YYYY-MM-DD" (school days) or ISO timestamps. */

type Named = { firstName?: string | null; middleName?: string | null; lastName?: string | null } | null | undefined;

export const fullName = (p: Named, withMiddle = false) =>
  p ? [p.firstName, withMiddle ? p.middleName : null, p.lastName].filter(Boolean).join(" ") : "";

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]!.toUpperCase())
    .join("") || "?";

/* 1 → "1 lesson", 3 → "3 lessons"; `many` for other plurals ("2 classes") */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* 1 → "1st", 2 → "2nd", 11 → "11th", 23 → "23rd" */
export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

/* 82.5 → "82.5%"; `empty` when there is no figure */
export const pct = (n: number | null | undefined, empty = "—") => (n === null || n === undefined ? empty : `${n}%`);

/* "FULL_TIME" → "Full time" */
export const enumLabel = (value: string | null | undefined) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ") : "";

export const enumOptions = (values: readonly string[], labels?: Record<string, string>) =>
  values.map(v => ({ value: v, label: labels?.[v] ?? enumLabel(v) }));

/* ---- The school's formats (D-90) ----
   Dates read one way everywhere, day before month ("9 Dec 2026"), in the school's time zone;
   times follow the school's 12- or 24-hour setting; amounts its currency and Indian
   (₹1,74,840.64) or international (₹174,840.64) grouping. Never the browser's locale. The
   settings come with the profile (GET /me `formats`, loaded at sign-in by AuthProvider) and
   are set here once, so every helper below can stay a plain function. */

export type TimeFormat = "12_HOUR" | "24_HOUR";
export type NumberGrouping = "INDIAN" | "INTERNATIONAL";
export type SchoolFormats = {
  timezone: string;
  currency: string;
  timeFormat: TimeFormat;
  numberGrouping: NumberGrouping;
};

/* Until the profile arrives (and on the platform console): an Indian school's */
const INDIA: SchoolFormats = {
  timezone: "Asia/Kolkata",
  currency: "INR",
  timeFormat: "12_HOUR",
  numberGrouping: "INDIAN"
};
let formats: SchoolFormats = INDIA;

export const setSchoolFormats = (next: Partial<SchoolFormats> | null | undefined) => {
  formats = { ...INDIA, ...Object.fromEntries(Object.entries(next ?? {}).filter(([, v]) => v)) };
};
export const schoolFormats = () => formats;

export const numberLocale = () => (formats.numberGrouping === "INTERNATIONAL" ? "en-US" : "en-IN");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n: number) => String(n).padStart(2, "0");

/* Formatters are costly to build: one per time zone */
const partsFormats = new Map<string, Intl.DateTimeFormat>();
const zoneParts = (instant: Date) => {
  const zone = formats.timezone;
  let f = partsFormats.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
    partsFormats.set(zone, f);
  }
  const p = Object.fromEntries(f.formatToParts(instant).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hours: Number(p.hour), minutes: Number(p.minute) };
};

/* The school day of a value: a school day ("2026-10-19") as it is, never shifted; a
   timestamp as the date it was in the school's time zone. null when it is not a date. */
export const schoolDay = (value: string | Date) => {
  if (typeof value === "string" && DATE_ONLY.test(value)) return value;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : zoneParts(d).date;
};

/* A school day in words, day before month, e.g.
   formatDayParts("2026-10-22", { weekday: "long", month: "long" }) → "Thursday, 22 October";
   { month: "short", year: true } → "22 Oct 2026"; { weekday: "short" } alone → "Thu" */
export function formatDayParts(
  value: string | Date | null | undefined,
  { weekday, month, year = false }: { weekday?: "long" | "short"; month?: "long" | "short"; year?: boolean }
) {
  if (!value) return "";
  const day = schoolDay(value);
  if (!day) return String(value);
  const [y, m, d] = day.split("-").map(Number);
  const name = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const dayMonth = month ? `${d} ${(month === "long" ? LONG_MONTHS : MONTHS)[m - 1]}${year ? ` ${y}` : ""}` : "";
  const weekdayText = weekday ? (weekday === "long" ? name : name.slice(0, 3)) : "";
  return [weekdayText, dayMonth].filter(Boolean).join(", ");
}

/* "2026-10-19" or a timestamp → "19 Oct 2026" */
export const formatDate = (value: string | null | undefined) => formatDayParts(value, { month: "short", year: true });

/* "2026-10-19" → "Monday" (or "Mon" with style "short") */
export const weekdayName = (value: string, style: "long" | "short" = "long") =>
  formatDayParts(value, { weekday: style });

/* "2026-10" → "October 2026", or "Oct 2026" with style "short"; "" without a month */
export function monthLabel(month: string | null | undefined, style: "long" | "short" = "long") {
  if (!month) return "";
  const [y, m] = month.split("-").map(Number);
  const names = style === "long" ? LONG_MONTHS : MONTHS;
  return names[m - 1] && y ? `${names[m - 1]} ${y}` : month;
}

const clockText = (hours: number, minutes: number) =>
  formats.timeFormat === "24_HOUR"
    ? `${pad(hours)}:${pad(minutes)}`
    : `${hours % 12 || 12}:${pad(minutes)} ${hours < 12 ? "AM" : "PM"}`;

/* A timestamp's time on the school's clock: "2:30 PM" or "14:30" */
export function formatTime(value: string | Date | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const { hours, minutes } = zoneParts(d);
  return clockText(hours, minutes);
}

/* "19 Oct 2026, 2:30 PM" */
export function formatDateTime(value: string | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return `${formatDate(value)}, ${formatTime(d)}`;
}

/* A time of day from the API, "08:30:00" → "08:30" (as time inputs take it) */
export const hhmm = (time: string | null | undefined) => (time ? time.slice(0, 5) : "");

/* A time of day, "14:45:00" → "2:45 PM" or "14:45" (the school's clock) */
export function formatClock(value: string | null | undefined) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  if (!Number.isFinite(h)) return value;
  return clockText(h, m || 0);
}

/* "08:45:00" → minutes since midnight */
export const minutesOf = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + (m || 0);
};

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export function relativeTime(value: string | null | undefined) {
  if (!value) return "";
  const diff = (new Date(value).getTime() - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return relative.format(Math.round(diff), "second");
  if (abs < 3600) return relative.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return relative.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return relative.format(Math.round(diff / 86400), "day");
  return formatDate(value);
}

/* An amount in the school's currency and grouping: 174840.64 → "₹1,74,840.64" (Indian) or
   "₹174,840.64" (international); `currency` for another one */
export function formatMoney(amount: number | string | null | undefined, currency = formats.currency) {
  if (amount === null || amount === undefined || amount === "") return "";
  const n = typeof amount === "string" ? Number(amount) : amount;
  try {
    return new Intl.NumberFormat(numberLocale(), { style: "currency", currency, maximumFractionDigits: 2 }).format(n);
  } catch {
    return n.toFixed(2);
  }
}

/* A count or measure with the school's grouping: 174840 → "1,74,840" (or "174,840") */
export const formatNumber = (n: number | string | null | undefined, maximumFractionDigits = 2) =>
  n === null || n === undefined || n === ""
    ? ""
    : new Intl.NumberFormat(numberLocale(), { maximumFractionDigits }).format(Number(n));

/* "₹" for INR, "$" for USD; the code itself when there is no symbol for it */
export const currencySymbol = (currency: string) => {
  try {
    return (
      new Intl.NumberFormat(numberLocale(), { style: "currency", currency })
        .formatToParts(0)
        .find(p => p.type === "currency")?.value ?? currency
    );
  } catch {
    return currency;
  }
};

/* A phone number for display: an Indian mobile written as one (10 digits starting 6-9, run
   together or as 5 + 5, after an optional +91, 91 or 0) as "+91 98860 00068"; anything else,
   such as a landline "+91 80 1234 5678", as typed with its spacing tidied */
export function formatPhone(value: string | null | undefined) {
  if (!value) return "";
  const typed = value.trim().replace(/\s+/g, " ");
  const national = [typed, typed.replace(/^(\+?91|0)[\s-]?(?=\d)/, "")].find(n => /^[6-9]\d{4}[\s-]?\d{5}$/.test(n));
  const mobile = national?.replace(/[\s-]/, "");
  return mobile ? `+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}` : typed;
}

/* The number to dial from a tel: link, in one international form (+91…) however it was typed:
   an Indian mobile (10 digits, or after 91 or 0), a landline after its trunk 0 (0 + 10 digits),
   00 for +; anything else as digits (and a leading +) only */
export function telHref(value: string) {
  const digits = value.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("00")) return `tel:+${digits.slice(2)}`;
  if (/^[6-9]\d{9}$/.test(digits)) return `tel:+91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `tel:+${digits}`;
  if (/^0\d{10}$/.test(digits)) return `tel:+91${digits.slice(1)}`;
  return `tel:${digits}`;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/* Today as YYYY-MM-DD in the school's time zone (the device's may differ) */
export const todayIso = () => zoneParts(new Date()).date;

/* Browser and OS from a user agent, for the devices list */
export function describeUserAgent(ua: string | null | undefined) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : /curl|node|undici/i.test(ua)
            ? "API client"
            : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Android/.test(ua)
          ? "Android"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}
