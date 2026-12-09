import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const ASSIGNMENTS_PATH = "/transport/assignments";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /transport/assignments rows (and GET …/:assignmentId). endDate: the last day of use, set
   when ended. AUD-032: a stop on a fee slab is billed at the slab's fee (effectiveMonthlyFee) */
export type SeatAssignment = Schemas["TransportAssignment"];

export type AssignInput = ApiBody<"/transport/assignments", "post">;
export type ChangeInput = ApiBody<"/transport/assignments/{assignmentId}/change", "post">;
type EndInput = ApiBody<"/transport/assignments/{assignmentId}/end", "post">;

export const assignSeat = (body: AssignInput) => api.post<SeatAssignment>(ASSIGNMENTS_PATH, body);

export const changeSeat = ({ id, ...body }: ChangeInput & { id: string }) =>
  api.post<SeatAssignment>(`${ASSIGNMENTS_PATH}/${segment(id)}/change`, body);

export const endSeat = ({ id, endDate }: EndInput & { id: string }) =>
  api.post<SeatAssignment>(`${ASSIGNMENTS_PATH}/${segment(id)}/end`, endDate ? { endDate } : {});

export const riderName = (a: Pick<SeatAssignment, "student">) =>
  `${a.student.user.firstName} ${a.student.user.lastName}`.trim();
