import { useQuery } from "@tanstack/react-query";
import { api, fetchAll, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const VENDORS_PATH = "/inventory/vendors";

/* Types generated from the API's OpenAPI document (npm run api:types). taxId: GSTIN for
   schools in India */
export type Vendor = Schemas["InventoryVendor"];

export type VendorInput = ApiBody<"/inventory/vendors", "post">;
export type VendorChanges = ApiBody<"/inventory/vendors/{vendorId}", "patch">;

export const createVendor = (body: VendorInput) => api.post<Vendor>(VENDORS_PATH, body);
export const updateVendor = ({ id, ...body }: VendorChanges & { id: string }) =>
  api.patch<Vendor>(`${VENDORS_PATH}/${segment(id)}`, body);
export const removeVendor = (id: string) => api.delete<null>(`${VENDORS_PATH}/${segment(id)}`);

/* Every vendor, for the receipt form's picker */
export function useAllVendors(enabled = true) {
  return useQuery({
    queryKey: [VENDORS_PATH, "all"],
    enabled,
    staleTime: 60_000,
    queryFn: () => fetchAll<Vendor>(VENDORS_PATH, {}, { maxRows: 1000 })
  });
}
