import { isApiError } from "@/common/api";

/* The server's refusals, placed on the field they are about */
export function bedErrorField(err: unknown): string | null {
  if (!isApiError(err)) return null;
  const m = err.message;
  if (/^Bed \d+ in .* is booked|bed \d+ does not exist/i.test(m)) return "bedNumber";
  if (/already has bed|not actively enrolled|cannot stay in|studentId/i.test(m)) return "studentId";
  if (/closed|under maintenance|no bed free|roomId/i.test(m)) return "roomId";
  if (/toDate/.test(m)) return "toDate";
  if (/fromDate|start/i.test(m)) return "fromDate";
  return null;
}
