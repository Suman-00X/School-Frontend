import { isApiError } from "@/common/api";

/* The server's refusals, placed on the field they are about */
export function seatErrorField(err: unknown): string | null {
  if (!isApiError(err)) return null;
  const m = err.message;
  /* The new seat would share days with an earlier one (each day is billed once) */
  if (/must start after/i.test(m)) return "startDate";
  if (/is full|has no vehicle|routeId/i.test(m)) return "routeId";
  if (/stop/i.test(m)) return "stopId";
  if (/not enrolled|already uses|studentId/i.test(m)) return "studentId";
  if (/startDate|effectiveDate/i.test(m)) return /effectiveDate/.test(m) ? "effectiveDate" : "startDate";
  if (/endDate/i.test(m)) return "endDate";
  return null;
}
