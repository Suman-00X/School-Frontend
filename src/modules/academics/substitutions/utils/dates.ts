import { formatDayParts } from "@/common/utils/format";
import { addDays } from "@/common/utils/dates";
/* "Today", "Tomorrow", else "Thursday, 22 October" */
export const dayName = (iso: string, today: string) => {
  if (iso === today) return "Today";
  if (iso === addDays(today, 1)) return "Tomorrow";
  return formatDayParts(iso, { weekday: "long", month: "long" });
};

export const longDate = (iso: string) => formatDayParts(iso, { weekday: "long", month: "long", year: true });
