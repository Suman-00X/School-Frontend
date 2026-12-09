import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const ITEMS_PATH = "/inventory/items";

/* Types generated from the API's OpenAPI document (npm run api:types). stockValue is stock ×
   average cost; GET /inventory/items/:itemId adds hasMovements (stock has moved, so the unit
   can't change) */
export type Item = Schemas["InventoryItem"] & { hasMovements?: boolean };

/* Stock on hand and average cost are kept by movements: the API refuses them here */
type ReadOnly = "stockOnHand" | "averageUnitCost";
export type ItemInput = Omit<ApiBody<"/inventory/items", "post">, ReadOnly>;
export type ItemChanges = Omit<ApiBody<"/inventory/items/{itemId}", "patch">, ReadOnly>;
export const createItem = (body: ItemInput) => api.post<Item>(ITEMS_PATH, body);
export const updateItem = ({ id, ...body }: ItemChanges & { id: string }) =>
  api.patch<Item>(`${ITEMS_PATH}/${segment(id)}`, body);
export const removeItem = (id: string) => api.delete<null>(`${ITEMS_PATH}/${segment(id)}`);

/* Every item, for the movement form's picker (stock and cost shown per option) */
export function useAllItems(enabled = true) {
  return useQuery({
    queryKey: [ITEMS_PATH, "all"],
    enabled,
    queryFn: () => fetchAll<Item>(ITEMS_PATH, {}, { maxRows: 2000 })
  });
}
