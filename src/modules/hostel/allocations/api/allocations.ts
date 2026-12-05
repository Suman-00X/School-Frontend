import { api, LONG_REQUEST_TIMEOUT_MS } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import type { Phase } from "../../shared/utils/format";

export const ALLOCATIONS_PATH = "/hostel/allocations";
export const AVAILABILITY_PATH = "/hostel/bed-availability";
export const ROLLOVERS_PATH = "/hostel/allocation-rollovers";

/* GET /hostel/allocations rows (and …/:allocationId). toDate is the last night; null = open-ended. */
export type Allocation = {
  id: string;
  studentId: string;
  hostelId: string;
  roomId: string;
  bedNumber: number;
  fromDate: string;
  toDate: string | null;
  status: "ACTIVE" | "CANCELLED";
  source: "DIRECT" | "TRANSFER" | "ROLLOVER";
  previousAllocationId: string | null;
  endReason: string | null;
  endedAt: string | null;
  notes: string | null;
  phase: Phase;
  student: {
    id: string;
    userId: string;
    studentCode: string;
    admissionNumber: string;
    user: { firstName: string; lastName: string };
  };
  hostel: { id: string; name: string; code: string; residentGender: string };
  room: {
    id: string;
    roomNumber: string;
    floor: number | null;
    roomType: string | null;
    monthlyFee: number | null;
    status: string;
  };
  createdAt: string;
};

export type AvailabilityRoom = {
  id: string;
  roomNumber: string;
  floor: number | null;
  roomType: string | null;
  monthlyFee: number | null;
  capacity: number;
  free: number;
  freeBeds: number[];
};

/* GET /hostel/bed-availability: beds free for the whole range, in rooms that take residents
   (?studentId= or ?gender=: only hostels that take them) */
export type Availability = {
  fromDate: string;
  toDate: string | null;
  studentId: string | null;
  /* The gender filtered by (the student's recorded one), or null */
  gender: string | null;
  totals: { hostels: number; rooms: number; capacity: number; free: number };
  hostels: {
    id: string;
    name: string;
    code: string;
    residentGender: string;
    capacity: number;
    free: number;
    byRoomType: { roomType: string | null; rooms: number; capacity: number; free: number }[];
    rooms: AvailabilityRoom[];
  }[];
};

export type RolloverEntry = {
  allocationId: string;
  student: { id: string; studentCode: string; name: string };
  bed: string | null;
};

/* POST /hostel/allocation-rollovers result (dry run or real) */
export type RolloverResult = {
  fromAcademicYear: { id: string; yearName: string; startDate: string; endDate: string };
  toAcademicYear: { id: string; yearName: string; startDate: string; endDate: string };
  dryRun: boolean;
  continued: (RolloverEntry & { newAllocationId: string })[];
  skipped: (RolloverEntry & { reason: string })[];
  resources: {
    continued: {
      assignmentId: string;
      resource: { id: string; name: string } | null;
      student: RolloverEntry["student"];
      newAssignmentId: string;
    }[];
    skipped: {
      assignmentId: string;
      resource: { id: string; name: string } | null;
      student: RolloverEntry["student"];
      reason: string;
    }[];
  } | null;
};

export type AllocateInput = ApiBody<"/hostel/allocations", "post">;
type AllocationChanges = ApiBody<"/hostel/allocations/{allocationId}", "patch">;
type TransferInput = ApiBody<"/hostel/allocations/{allocationId}/transfer", "post">;
type VacateInput = ApiBody<"/hostel/allocations/{allocationId}/vacate", "post">;
type CancelInput = ApiBody<"/hostel/allocations/{allocationId}/cancellation", "post">;
/* The page always says whether to include resources and whether it is a dry run */
type RolloverInput = Required<ApiBody<"/hostel/allocation-rollovers", "post">>;

export const allocateBed = (body: AllocateInput) => api.post<Allocation>(ALLOCATIONS_PATH, body);

export const updateAllocation = ({ id, ...body }: AllocationChanges & { id: string }) =>
  api.patch<Allocation>(`${ALLOCATIONS_PATH}/${id}`, body);

export const transferBed = ({ id, ...body }: TransferInput & { id: string }) =>
  api.post<Allocation>(`${ALLOCATIONS_PATH}/${id}/transfer`, body);

export const vacateBed = ({ id, ...body }: VacateInput & { id: string }) =>
  api.post<Allocation>(`${ALLOCATIONS_PATH}/${id}/vacate`, body);

/* A transfer's booking gives back the bed the student moved from, unless restorePrevious is false */
export const cancelAllocation = ({ id, reason, restorePrevious }: CancelInput & { id: string }) =>
  api.post<Allocation & { restoredAllocation: Allocation | null }>(`${ALLOCATIONS_PATH}/${id}/cancellation`, {
    ...(reason && { reason }),
    ...(restorePrevious === false && { restorePrevious })
  });

export const runRollover = (body: RolloverInput) =>
  api.post<RolloverResult>(ROLLOVERS_PATH, body, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });

/* "Bed 2, Room A-101, Aravali House" */
export const bedLabel = (a: Pick<Allocation, "bedNumber" | "room" | "hostel">) =>
  `Bed ${a.bedNumber}, room ${a.room.roomNumber}, ${a.hostel.name}`;
