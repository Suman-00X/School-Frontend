import { api } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";
import type { RoomStatus } from "../../shared/utils/format";

export const ROOMS_PATH = "/hostel/rooms";

/* GET /hostel/rooms rows: today's occupied count and free bed numbers */
export type Room = {
  id: string;
  hostelId: string;
  roomNumber: string;
  floor: number | null;
  capacity: number;
  roomType: string | null;
  monthlyFee: number | null;
  status: RoomStatus;
  description: string | null;
  hostel: { id: string; name: string; code: string; residentGender: string };
  occupied: number;
  freeBeds: number[];
};

/* floor: null clears it */
export type RoomInput = ApiBody<"/hostel/rooms", "post">;
export type RoomChanges = ApiBody<"/hostel/rooms/{roomId}", "patch">;
export const createRoom = (body: RoomInput) => api.post<Room>(ROOMS_PATH, body);
export const updateRoom = ({ id, ...body }: RoomChanges & { id: string }) =>
  api.patch<Room>(`${ROOMS_PATH}/${id}`, body);
export const removeRoom = (id: string) => api.delete<unknown>(`${ROOMS_PATH}/${id}`);
