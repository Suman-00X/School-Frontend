import { api, LONG_REQUEST_TIMEOUT_MS, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const ALLOCATIONS_PATH = "/hostel/allocations";
export const AVAILABILITY_PATH = "/hostel/bed-availability";
export const ROLLOVERS_PATH = "/hostel/allocation-rollovers";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /hostel/allocations rows (and …/:allocationId). toDate is the last night; null = open-ended. */
export type Allocation = Schemas["HostelAllocation"];

/* GET /hostel/bed-availability: beds free for the whole range, in rooms that take residents
   (?studentId= or ?gender=: only hostels that take them). gender: the one filtered by (the
   student's recorded one), or null */
export type Availability = Schemas["HostelBedAvailability"];
export type AvailabilityRoom = Availability["hostels"][number]["rooms"][number];

/* POST /hostel/allocation-rollovers result (dry run or real) */
export type RolloverResult = Schemas["HostelRollover"];
export type RolloverEntry = Omit<RolloverResult["skipped"][number], "reason">;

export type AllocateInput = ApiBody<"/hostel/allocations", "post">;
type AllocationChanges = ApiBody<"/hostel/allocations/{allocationId}", "patch">;
type TransferInput = ApiBody<"/hostel/allocations/{allocationId}/transfer", "post">;
type VacateInput = ApiBody<"/hostel/allocations/{allocationId}/vacate", "post">;
type CancelInput = ApiBody<"/hostel/allocations/{allocationId}/cancellation", "post">;
/* The page always says whether to include resources and whether it is a dry run */
type RolloverInput = Required<ApiBody<"/hostel/allocation-rollovers", "post">>;

export const allocateBed = (body: AllocateInput) => api.post<Allocation>(ALLOCATIONS_PATH, body);

export const updateAllocation = ({ id, ...body }: AllocationChanges & { id: string }) =>
  api.patch<Allocation>(`${ALLOCATIONS_PATH}/${segment(id)}`, body);

export const transferBed = ({ id, ...body }: TransferInput & { id: string }) =>
  api.post<Allocation>(`${ALLOCATIONS_PATH}/${segment(id)}/transfer`, body);

export const vacateBed = ({ id, ...body }: VacateInput & { id: string }) =>
  api.post<Allocation>(`${ALLOCATIONS_PATH}/${segment(id)}/vacate`, body);

/* A transfer's booking gives back the bed the student moved from, unless restorePrevious is false */
export const cancelAllocation = ({ id, reason, restorePrevious }: CancelInput & { id: string }) =>
  api.post<Schemas["HostelAllocationCancelled"]>(`${ALLOCATIONS_PATH}/${segment(id)}/cancellation`, {
    ...(reason && { reason }),
    ...(restorePrevious === false && { restorePrevious })
  });

export const runRollover = (body: RolloverInput) =>
  api.post<RolloverResult>(ROLLOVERS_PATH, body, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });

/* "Bed 2, Room A-101, Aravali House" */
export const bedLabel = (a: Pick<Allocation, "bedNumber" | "room" | "hostel">) =>
  `Bed ${a.bedNumber}, room ${a.room.roomNumber}, ${a.hostel.name}`;
