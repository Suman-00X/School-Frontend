/* GET /helpdesk/reports/summary?from&to: open now; for tickets raised in the range (default:
   the last 12 months), volume, satisfaction, and the split by category, type, priority and
   month. Anonymous tickets are counted, never named. SLA disabled (D-89): no overdue counts,
   response or resolution times. */
export const SUMMARY_PATH = "/helpdesk/reports/summary";

export type HelpdeskSummary = {
  range: { from: string; to: string };
  open: {
    total: number;
    open: number;
    inProgress: number;
    onHold: number;
    reopened: number;
    unassigned: number;
  };
  volume: { raised: number; resolved: number; closed: number; withdrawn: number; anonymous: number };
  satisfaction: { average: number | null; ratings: number; distribution: { stars: number; count: number }[] };
  byCategory: { categoryId: string; name: string; isEnabled: boolean; isActive: boolean; raised: number; openNow: number; averageRating: number | null }[];
  byType: { key: string; raised: number }[];
  byPriority: { key: string; raised: number }[];
  monthly: { month: string; raised: number; resolved: number }[];
};

/* "2026-07" -> "Jul 2026" */
export const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "numeric" });
