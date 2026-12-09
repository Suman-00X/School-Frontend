import { useApiGet } from "@/common/hooks";
import type { Schemas } from "@/common/api/contract";

export const MY_WARDENSHIP_PATH = "/hostel/my-wardenship";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /hostel/my-wardenship: each hostel the signed-in person is warden of, who sleeps there
   today (residents, by room and bed) and the beds booked from a later day (upcoming) */
export type WardenHostel = Schemas["MyWardenship"];

/* One bed in a warden's hostel */
export type WardenResident = WardenHostel["residents"][number];

export const useMyWardenship = () => useApiGet<WardenHostel[]>(MY_WARDENSHIP_PATH);
