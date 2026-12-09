import { segment } from "@/common/api";
import type { Schemas } from "@/common/api/contract";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /transport/routes/:routeId/roster (selected year) */
export type Roster = Schemas["TransportRoster"];

export const rosterPath = (routeId: string) => `/transport/routes/${routeId}/roster`;
