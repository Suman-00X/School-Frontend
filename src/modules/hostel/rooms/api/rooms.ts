import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const ROOMS_PATH = "/hostel/rooms";

/* GET /hostel/rooms rows: today's occupied count and free bed numbers (types generated from
   the API's OpenAPI document, npm run api:types) */
export type Room = Schemas["HostelRoom"];

/* floor: null clears it */
export type RoomInput = ApiBody<"/hostel/rooms", "post">;
export type RoomChanges = ApiBody<"/hostel/rooms/{roomId}", "patch">;
export const createRoom = (body: RoomInput) => api.post<Room>(ROOMS_PATH, body);
export const updateRoom = ({ id, ...body }: RoomChanges & { id: string }) =>
  api.patch<Room>(`${ROOMS_PATH}/${segment(id)}`, body);
export const removeRoom = (id: string) => api.delete<unknown>(`${ROOMS_PATH}/${segment(id)}`);
