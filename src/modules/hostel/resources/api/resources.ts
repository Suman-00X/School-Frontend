import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const RESOURCES_PATH = "/hostel/resources";

/* GET /hostel/resources rows: today's holders (inUse) and capacity left (available) (types
   generated from the API's OpenAPI document, npm run api:types) */
export type Resource = Schemas["HostelResource"];

export type ResourceInput = ApiBody<"/hostel/resources", "post">;
export type ResourcePatch = ApiBody<"/hostel/resources/{resourceId}", "patch">;

export const createResource = (body: ResourceInput) => api.post<Resource>(RESOURCES_PATH, body);
export const updateResource = ({ id, ...body }: ResourcePatch & { id: string }) =>
  api.patch<Resource>(`${RESOURCES_PATH}/${segment(id)}`, body);
export const removeResource = (id: string) => api.delete<unknown>(`${RESOURCES_PATH}/${segment(id)}`);
