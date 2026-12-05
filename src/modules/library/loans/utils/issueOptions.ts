import { formatDate, todayIso } from "@/common/utils/format";

export type IssueOptions = { issuedOn: string; backdateReason: string; dueDate: string; overrideReason: string };
export const NO_OPTIONS: IssueOptions = { issuedOn: "", backdateReason: "", dueDate: "", overrideReason: "" };

/* "Back-dated to 3 Oct · due 20 Oct · block overridden" */
export function optionsSummary(o: IssueOptions) {
  const parts = [
    o.issuedOn && o.issuedOn !== todayIso() && `Back-dated to ${formatDate(o.issuedOn)}`,
    o.dueDate && `due ${formatDate(o.dueDate)}`,
    o.overrideReason && "block overridden"
  ].filter(Boolean) as string[];
  if (!parts.length) return "";
  const s = parts.join(" · ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
