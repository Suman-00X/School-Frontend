import { api, type Query } from "@/common/api";
import { useApiGet, useApiList } from "@/common/hooks";
import type { PersonValues, UserSummary } from "@/modules/users/shared";

export const PARENTS_PATH = "/users/parents";

/* Occupation, income and notes come only on a single record and only with
   users.parents.readSensitive (absent otherwise, and never in the list) */
export type Parent = {
  id: string;
  userId: string;
  parentCode: string;
  occupation?: string | null;
  /* numeric column: comes back as a string ("1200000.00") */
  annualIncome?: string | null;
  description?: string | null;
  createdAt: string;
  /* The record's version: sent back when editing it (If-Match) */
  updatedAt: string;
  user: UserSummary;
};

export type ParentProfileBody = { occupation?: string; annualIncome?: number; description?: string };
export type NewParentBody = { user: Partial<PersonValues>; profile: ParentProfileBody };

export const useParents = (query: Query) => useApiList<Parent>(PARENTS_PATH, query);
export const useParent = (parentId: string | null) => useApiGet<Parent>(parentId ? `${PARENTS_PATH}/${parentId}` : null);

export const createParent = (body: NewParentBody) => api.post<Parent>(PARENTS_PATH, body);

/* The row comes back without `user`; callers refetch */
export const updateParent = ({ parentId, version, ...body }: ParentProfileBody & { parentId: string; version?: string }) =>
  api.patch<Parent>(`${PARENTS_PATH}/${parentId}`, body, { version });
