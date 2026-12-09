import { useApiGet } from "@/common/hooks";
import type { Schemas } from "@/common/api/contract";

/* GET /me/home-counts (AUD-155): the totals the Get started card and the Today figures show, in
   one read. A count is there only when the person may read its list; year-bound counts are for
   the selected year. */
export type HomeCounts = Schemas["HomeCounts"];
export type HomeCountKey = keyof HomeCounts["counts"];
export const HOME_COUNTS_PATH = "/me/home-counts";

export function useHomeCounts(enabled = true) {
  return useApiGet<HomeCounts>(HOME_COUNTS_PATH, undefined, { enabled });
}
