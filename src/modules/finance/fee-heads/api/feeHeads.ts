import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { Option } from "@/common/ui";
import type { ApiBody, Schemas } from "@/common/api/contract";

/* What a fee is for: Tuition, Transport, Exam… (school-wide). code: upper case, 2–20 letters,
   digits, - or _; inUse: a fee structure, concession or invoice names it, so it can't be removed */
export type FeeHead = Schemas["FeeHeadUsage"];

export type FeeHeadInput = ApiBody<"/finance/fee-heads", "post">;
export type FeeHeadChanges = ApiBody<"/finance/fee-heads/{feeHeadId}", "patch">;

export const FEE_HEADS_PATH = "/finance/fee-heads";

export const createFeeHead = (body: FeeHeadInput) => api.post<FeeHead>(FEE_HEADS_PATH, body);
export const updateFeeHead = ({ id, ...body }: FeeHeadChanges & { id: string }) =>
  api.patch<Schemas["FeeHead"]>(`${FEE_HEADS_PATH}/${segment(id)}`, body);
export const removeFeeHead = (id: string) => api.delete<null>(`${FEE_HEADS_PATH}/${segment(id)}`);

/* Every fee head, for pickers (a school has a handful) */
export function useFeeHeadOptions(enabled = true) {
  const { can } = useAuth();
  const allowed = enabled && can("finance.feeHeads.read");
  const q = useQuery({
    queryKey: [FEE_HEADS_PATH, { all: true }],
    enabled: allowed,
    staleTime: 60_000,
    queryFn: () => fetchAll<FeeHead>(FEE_HEADS_PATH, {}, { maxPages: 5 })
  });
  const options = useMemo<Option[]>(
    () => (q.data ?? []).map(h => ({ value: h.id, label: h.name, description: h.code })),
    [q.data]
  );
  const byId = useMemo(() => new Map((q.data ?? []).map(h => [h.id, h])), [q.data]);
  return { allowed, heads: q.data ?? [], options, byId, isLoading: q.isLoading };
}
