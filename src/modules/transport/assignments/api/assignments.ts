import { api } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import type { Direction } from "../../shared/utils/format";

export const ASSIGNMENTS_PATH = "/transport/assignments";

/* GET /transport/assignments rows (and GET …/:assignmentId) */
export type SeatAssignment = {
  id: string;
  academicYearId: string;
  studentId: string;
  routeId: string;
  stopId: string;
  direction: Direction;
  startDate: string;
  /* The last day of use; set when ended */
  endDate: string | null;
  status: "ACTIVE" | "ENDED";
  endedAt: string | null;
  previousAssignmentId: string | null;
  notes: string | null;
  student: { id: string; studentCode: string; admissionNumber: string; user: { firstName: string; lastName: string } };
  route: { id: string; name: string; code: string };
  stop: {
    id: string;
    name: string;
    sequence: number;
    pickupTime: string | null;
    dropTime: string | null;
    landmark: string | null;
    monthlyFee: number;
    /* AUD-032: a stop on a fee slab is billed at the slab's fee (effectiveMonthlyFee) */
    feeSlab?: { id: string; name: string; monthlyFee: number } | null;
    effectiveMonthlyFee?: number;
  };
  createdAt: string;
};

export type AssignInput = ApiBody<"/transport/assignments", "post">;
export type ChangeInput = ApiBody<"/transport/assignments/{assignmentId}/change", "post">;
type EndInput = ApiBody<"/transport/assignments/{assignmentId}/end", "post">;

export const assignSeat = (body: AssignInput) => api.post<SeatAssignment>(ASSIGNMENTS_PATH, body);

export const changeSeat = ({ id, ...body }: ChangeInput & { id: string }) =>
  api.post<SeatAssignment>(`${ASSIGNMENTS_PATH}/${id}/change`, body);

export const endSeat = ({ id, endDate }: EndInput & { id: string }) =>
  api.post<SeatAssignment>(`${ASSIGNMENTS_PATH}/${id}/end`, endDate ? { endDate } : {});

export const riderName = (a: Pick<SeatAssignment, "student">) =>
  `${a.student.user.firstName} ${a.student.user.lastName}`.trim();
