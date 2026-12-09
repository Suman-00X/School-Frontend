import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const CATEGORIES_PATH = "/inventory/categories";

/* Types generated from the API's OpenAPI document (npm run api:types) */
export type Category = Schemas["InventoryCategory"];
export type CategoryInput = ApiBody<"/inventory/categories", "post">;
export type CategoryChanges = ApiBody<"/inventory/categories/{categoryId}", "patch">;

export const createCategory = (body: CategoryInput) => api.post<Category>(CATEGORIES_PATH, body);
export const updateCategory = ({ id, ...body }: CategoryChanges & { id: string }) =>
  api.patch<Category>(`${CATEGORIES_PATH}/${segment(id)}`, body);
export const removeCategory = (id: string) => api.delete<null>(`${CATEGORIES_PATH}/${segment(id)}`);

/* Every category (a short list), for filters and pickers */
export function useAllCategories(enabled = true) {
  return useQuery({
    queryKey: [CATEGORIES_PATH, "all"],
    enabled,
    staleTime: 60_000,
    queryFn: () => fetchAll<Category>(CATEGORIES_PATH, {}, { maxRows: 1000 })
  });
}
