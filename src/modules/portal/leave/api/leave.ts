import { api, segment } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import type { StudentLeave } from "@/modules/academics";
import { studentPath } from "../../shared/api/students";

/* GET/POST /me/students/:studentId/leave-requests (the list is the year picked in the portal,
   sent as X-Academic-Year-Id; applying picks the year the dates fall in) and POST …/:requestId/cancellation */
export const leavePath = (studentId: string) => `${studentPath(studentId)}/leave-requests`;

export type LeaveApplication = ApiBody<"/me/students/{studentId}/leave-requests", "post">;
type CancelInput = ApiBody<"/me/students/{studentId}/leave-requests/{requestId}/cancellation", "post">;
export const applyLeave = ({ studentId, ...body }: LeaveApplication & { studentId: string }) =>
  api.post<StudentLeave>(leavePath(studentId), body);

export const cancelLeave = ({ studentId, requestId, reason }: CancelInput & { studentId: string; requestId: string }) =>
  api.post<StudentLeave>(`${leavePath(studentId)}/${segment(requestId)}/cancellation`, reason ? { reason } : {});
