import { todayIso } from "@/common/utils/format";

export const REPORTS = [
  { id: "current-loans", label: "Books on loan", about: "Everything out right now, with fines so far" },
  { id: "overdue", label: "Overdue", about: "Books past their due date, most overdue first" },
  { id: "fines-collected", label: "Fines collected", about: "Payments and waivers in a period" },
  { id: "fines-outstanding", label: "Fines outstanding", about: "Who owes what today" },
  { id: "most-borrowed", label: "Most borrowed", about: "The titles lent most often in a period" },
  { id: "inactive-borrowers", label: "Inactive borrowers", about: "Students and staff with no loan since a date" },
  { id: "acquisitions", label: "Acquisitions", about: "Copies added in a period, with their value" }
] as const;
export type ReportId = (typeof REPORTS)[number]["id"];

export const PERIOD = new Set<ReportId>(["fines-collected", "most-borrowed", "acquisitions"]);
/* Reports whose list grows with the school: the API sends it a page at a time */
export const PAGED = new Set<ReportId>(["current-loans", "overdue", "fines-outstanding", "inactive-borrowers"]);
export const startOfMonth = () => `${todayIso().slice(0, 8)}01`;
export const startOfYear = () => `${todayIso().slice(0, 4)}-01-01`;
