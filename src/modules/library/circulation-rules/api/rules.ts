import { api, segment } from "@/common/api";
import { useApiMutation } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";
import type { CirculationRule } from "../../shared/api/types";

export const RULES_PATH = "/library/circulation-rules";

export type RuleInput = ApiBody<"/library/circulation-rules", "post">;
export type RuleChanges = ApiBody<"/library/circulation-rules/{ruleId}", "patch">;
const invalidate = [RULES_PATH];

export const useCreateRule = () =>
  useApiMutation((body: RuleInput) => api.post<CirculationRule>(RULES_PATH, body), { invalidate });

export const useUpdateRule = () =>
  useApiMutation(
    ({ id, ...body }: RuleChanges & { id: string }) => api.patch<CirculationRule>(`${RULES_PATH}/${segment(id)}`, body),
    { invalidate }
  );

export const useDeleteRule = () =>
  useApiMutation((id: string) => api.delete<CirculationRule>(`${RULES_PATH}/${segment(id)}`), { invalidate });
