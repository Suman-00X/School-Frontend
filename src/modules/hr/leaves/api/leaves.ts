import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const LEAVE_TYPES_PATH = "/hr/leave-types";
export const LEAVE_REQUESTS_PATH = "/hr/leave-requests";
export const LEAVE_BALANCES_PATH = "/hr/leave-balances";

/* Types generated from the API's OpenAPI document (npm run api:types). annualQuotaDays: days per
   calendar year, steps of 0.5 */
export type LeaveType = Schemas["LeaveType"];

export type LeaveTypeInput = ApiBody<"/hr/leave-types", "post">;
export type LeaveTypeChanges = ApiBody<"/hr/leave-types/{leaveTypeId}", "patch">;
type DecisionInput = ApiBody<"/hr/leave-requests/{requestId}/decision", "post">;
type CancelInput = ApiBody<"/hr/leave-requests/{requestId}/cancellation", "post">;
export const LEAVE_STATUSES = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

/* days: working days, fixed when applied */
export type LeaveRequest = Schemas["LeaveRequest"];
/* After a decision: the days marked on the register; after a cancellation: the days cleared */
export type LeaveDecided = Schemas["LeaveRequestDecided"];
export type LeaveCancelled = Schemas["LeaveRequestCancelled"];

export type LeaveBalances = Schemas["LeaveBalances"];
export type LeaveBalance = LeaveBalances["balances"][number];

export const createLeaveType = (body: LeaveTypeInput) => api.post<LeaveType>(LEAVE_TYPES_PATH, body);
export const updateLeaveType = ({ id, ...body }: LeaveTypeChanges & { id: string }) =>
  api.patch<LeaveType>(`${LEAVE_TYPES_PATH}/${segment(id)}`, body);
export const removeLeaveType = (id: string) => api.delete<null>(`${LEAVE_TYPES_PATH}/${segment(id)}`);

export const decideLeave = ({ id, ...body }: DecisionInput & { id: string }) =>
  api.post<LeaveDecided>(`${LEAVE_REQUESTS_PATH}/${segment(id)}/decision`, body);

export const cancelLeave = ({ id, ...body }: CancelInput & { id: string }) =>
  api.post<LeaveCancelled>(`${LEAVE_REQUESTS_PATH}/${segment(id)}/cancellation`, body);
