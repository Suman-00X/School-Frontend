import { api } from "@/common/api";
import { useApiList } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";

export const FEE_SLABS_PATH = "/transport/fee-slabs";

/* A fee band ("Up to 5 km", "Zone B"): stops on it charge its monthly fee instead of their own,
   so one change re-prices every stop in the band (AUD-032). stops: how many stops it prices. */
export type FeeSlab = {
  id: string;
  name: string;
  monthlyFee: number;
  description: string | null;
  stops: number;
  createdAt: string;
  updatedAt: string;
};

export type FeeSlabInput = ApiBody<"/transport/fee-slabs", "post">;
export type FeeSlabChanges = ApiBody<"/transport/fee-slabs/{feeSlabId}", "patch">;

export const createFeeSlab = (body: FeeSlabInput) => api.post<FeeSlab>(FEE_SLABS_PATH, body);
export const updateFeeSlab = ({ id, ...body }: FeeSlabChanges & { id: string }) =>
  api.patch<FeeSlab>(`${FEE_SLABS_PATH}/${id}`, body);
export const removeFeeSlab = (id: string) => api.delete<unknown>(`${FEE_SLABS_PATH}/${id}`);

/* Every slab (a school has a handful): the stop editor's picker */
export function useAllFeeSlabs(enabled = true) {
  return useApiList<FeeSlab>(FEE_SLABS_PATH, { limit: 100 }, { enabled });
}
