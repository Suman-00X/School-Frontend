import { api, segment } from "@/common/api";
import { useApiGet, useApiList } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const HOSTELS_PATH = "/hostel/hostels";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /hostel/hostels rows (and …/:hostelId) */
export type Hostel = Schemas["Hostel"];
export type Warden = NonNullable<Hostel["warden"]>;

/* contactPhone: null clears it */
export type HostelInput = ApiBody<"/hostel/hostels", "post">;
export type HostelChanges = ApiBody<"/hostel/hostels/{hostelId}", "patch">;
/* GET /hostel/hostels/:hostelId/occupancy?on= : beds taken and free on one day. allocatable:
   free from the day on, open-ended (0 in a room that takes no residents); bookedLater: free
   beds already booked from a later day */
export type Occupancy = Schemas["HostelOccupancy"];
export type Occupant = Occupancy["rooms"][number]["occupants"][number];

export const createHostel = (body: HostelInput) => api.post<Hostel>(HOSTELS_PATH, body);
export const updateHostel = ({ id, ...body }: HostelChanges & { id: string }) =>
  api.patch<Hostel>(`${HOSTELS_PATH}/${segment(id)}`, body);
export const removeHostel = (id: string) => api.delete<null>(`${HOSTELS_PATH}/${segment(id)}`);

export const occupancyPath = (hostelId: string) => `${HOSTELS_PATH}/${segment(hostelId)}/occupancy`;

/* Every hostel (a school has a few): switchers and pickers */
export function useAllHostels(enabled = true) {
  return useApiList<Hostel>(HOSTELS_PATH, { limit: 100 }, { enabled });
}

export function useOccupancy(hostelId: string | null, on?: string, enabled = true) {
  return useApiGet<Occupancy>(hostelId && enabled ? occupancyPath(hostelId) : null, on ? { on } : undefined);
}

export const wardenName = (w: Warden | null) => (w ? `${w.firstName} ${w.lastName}`.trim() : "");
