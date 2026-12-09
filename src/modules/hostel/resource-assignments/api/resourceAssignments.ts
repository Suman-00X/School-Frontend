import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const RESOURCE_ASSIGNMENTS_PATH = "/hostel/resource-assignments";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /hostel/resource-assignments rows (and …/:assignmentId). toDate null = open-ended. room:
   the room of the bed it is tied to, else the resource's room; null for a standalone hostel-wide one */
export type ResourceAssignment = Schemas["HostelResourceAssignment"];

export type GiveInput = ApiBody<"/hostel/resource-assignments", "post">;
type AssignmentChanges = ApiBody<"/hostel/resource-assignments/{assignmentId}", "patch">;
type ReleaseInput = ApiBody<"/hostel/resource-assignments/{assignmentId}/release", "post">;
type CancelInput = ApiBody<"/hostel/resource-assignments/{assignmentId}/cancellation", "post">;

export const giveResource = (body: GiveInput) => api.post<ResourceAssignment>(RESOURCE_ASSIGNMENTS_PATH, body);

export const updateResourceAssignment = ({ id, ...body }: AssignmentChanges & { id: string }) =>
  api.patch<ResourceAssignment>(`${RESOURCE_ASSIGNMENTS_PATH}/${segment(id)}`, body);

export const releaseResource = ({ id, ...body }: ReleaseInput & { id: string }) =>
  api.post<ResourceAssignment>(`${RESOURCE_ASSIGNMENTS_PATH}/${segment(id)}/release`, body);

export const cancelResourceAssignment = ({ id, reason }: CancelInput & { id: string }) =>
  api.post<ResourceAssignment>(`${RESOURCE_ASSIGNMENTS_PATH}/${segment(id)}/cancellation`, reason ? { reason } : {});
