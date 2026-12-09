import { api, segment } from "@/common/api";
import { useApiGet, useApiList } from "@/common/hooks";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";

export const PARENTS_PATH = "/users/parents";

/* Types generated from the API's OpenAPI document (npm run api:types). Occupation, income and
   notes come only on a single record and only with users.parents.readSensitive (absent
   otherwise, and never in the list) */
export type Parent = Schemas["Parent"];
/* What an edit answers: the profile without `user` (callers refetch) */
export type ParentProfile = Schemas["ParentProfile"];

export type ParentProfileBody = ApiBody<"/users/parents/{parentId}", "patch">;
export type NewParentBody = ApiBody<"/users/parents", "post">;
export type ParentFilters = ApiQuery<"/users/parents">;

export const useParents = (query: ParentFilters) => useApiList<Parent>(PARENTS_PATH, query);
export const useParent = (parentId: string | null) =>
  useApiGet<Parent>(parentId ? `${PARENTS_PATH}/${segment(parentId)}` : null);

export const createParent = (body: NewParentBody) => api.post<Parent>(PARENTS_PATH, body);

export const updateParent = ({
  parentId,
  version,
  ...body
}: ParentProfileBody & { parentId: string; version?: string }) =>
  api.patch<ParentProfile>(`${PARENTS_PATH}/${segment(parentId)}`, body, { version });
