import { api } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import type { Phase, ResourceType } from "../../shared/utils/format";

export const RESOURCE_ASSIGNMENTS_PATH = "/hostel/resource-assignments";

/* GET /hostel/resource-assignments rows (and …/:assignmentId). toDate null = open-ended. */
export type ResourceAssignment = {
  id: string;
  resourceId: string;
  studentId: string;
  hostelId: string;
  allocationId: string | null;
  planType: string | null;
  fromDate: string;
  toDate: string | null;
  status: "ACTIVE" | "CANCELLED";
  previousAssignmentId: string | null;
  endReason: string | null;
  notes: string | null;
  phase: Phase;
  resource: {
    id: string;
    hostelId: string;
    roomId: string | null;
    name: string;
    resourceType: ResourceType;
    customType: string | null;
    capacity: number;
    monthlyFee: number | null;
  };
  student: { id: string; studentCode: string; admissionNumber: string; user: { firstName: string; lastName: string } };
  allocation: {
    id: string;
    roomId: string;
    bedNumber: number;
    fromDate: string;
    toDate: string | null;
    status: string;
  } | null;
  /* The room of the bed it is tied to, else the resource's room; null for a standalone hostel-wide one */
  room: { id: string; roomNumber: string; floor: number | null } | null;
  createdAt: string;
};

export type GiveInput = ApiBody<"/hostel/resource-assignments", "post">;
type AssignmentChanges = ApiBody<"/hostel/resource-assignments/{assignmentId}", "patch">;
type ReleaseInput = ApiBody<"/hostel/resource-assignments/{assignmentId}/release", "post">;
type CancelInput = ApiBody<"/hostel/resource-assignments/{assignmentId}/cancellation", "post">;

export const giveResource = (body: GiveInput) => api.post<ResourceAssignment>(RESOURCE_ASSIGNMENTS_PATH, body);

export const updateResourceAssignment = ({ id, ...body }: AssignmentChanges & { id: string }) =>
  api.patch<ResourceAssignment>(`${RESOURCE_ASSIGNMENTS_PATH}/${id}`, body);

export const releaseResource = ({ id, ...body }: ReleaseInput & { id: string }) =>
  api.post<ResourceAssignment>(`${RESOURCE_ASSIGNMENTS_PATH}/${id}/release`, body);

export const cancelResourceAssignment = ({ id, reason }: CancelInput & { id: string }) =>
  api.post<ResourceAssignment>(`${RESOURCE_ASSIGNMENTS_PATH}/${id}/cancellation`, reason ? { reason } : {});
