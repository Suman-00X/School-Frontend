import { api, segment } from "@/common/api";
import { useApiGet, useApiMutation } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";
import type { Hold } from "../../shared/api/types";

export const HOLDS_PATH = "/library/holds";

/* A hold changes its book's counts and may move a copy */
const invalidate = [HOLDS_PATH, "/library/books", "/library/catalogue", "/library/copies", "/library/borrowers"];

/* Staff place a hold for a named borrower */
export type HoldInput = ApiBody<"/library/holds", "post">;
type CancelInput = ApiBody<"/library/holds/{holdId}/cancellation", "post">;

export const useHold = (holdId: string | null) => useApiGet<Hold>(holdId ? `${HOLDS_PATH}/${segment(holdId)}` : null);

export const usePlaceHold = () => useApiMutation((body: HoldInput) => api.post<Hold>(HOLDS_PATH, body), { invalidate });

export const useCancelHold = () =>
  useApiMutation(
    ({ id, reason }: CancelInput & { id: string }) =>
      api.post<Hold>(`${HOLDS_PATH}/${segment(id)}/cancellation`, reason ? { reason } : {}),
    { invalidate }
  );
