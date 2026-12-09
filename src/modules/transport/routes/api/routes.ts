import { api, segment } from "@/common/api";
import { useApiList } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const ROUTES_PATH = "/transport/routes";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* A stop; times are "07:05:00". AUD-032: a stop on a fee slab charges the slab's fee
   (effectiveMonthlyFee) instead of its own */
export type RouteStop = Schemas["TransportRouteStop"];

/* The route's vehicle; expiredDocuments ran out before today (seats can still be given, with a warning) */
export type RouteVehicle = NonNullable<TransportRoute["vehicle"]>;

/* Seats in the selected year; capacity and available are null when the route has no vehicle */
export type Occupancy = TransportRoute["occupancy"];

/* GET /transport/routes rows */
export type TransportRoute = Schemas["TransportRoute"];

/* GET /transport/routes/:routeId: stops carry the students using them in the year */
export type RouteDetail = TransportRoute & { stops: (RouteStop & { assignedCount: number })[] };

/* A stop as sent: `id` keeps an existing stop (and its students); sequence follows the order sent */
export type RouteInput = ApiBody<"/transport/routes", "post">;
export type StopInput = RouteInput["stops"][number];
export type RouteChanges = ApiBody<"/transport/routes/{routeId}", "patch">;

export const createRoute = (body: RouteInput) => api.post<RouteDetail>(ROUTES_PATH, body);

export const updateRoute = ({ id, ...body }: RouteChanges & { id: string }) =>
  api.patch<RouteDetail>(`${ROUTES_PATH}/${segment(id)}`, body);

export const removeRoute = (id: string) => api.delete<unknown>(`${ROUTES_PATH}/${segment(id)}`);

/* Every route (a school runs a handful): pickers, filters and "which route a vehicle serves" */
export function useAllRoutes(enabled = true) {
  return useApiList<TransportRoute>(ROUTES_PATH, { limit: 100 }, { enabled });
}

/* "12 of 40 seats free" */
export const seatsFreeLabel = (o: Occupancy) =>
  o.capacity === null ? "No vehicle: cannot take students" : `${o.available} of ${o.capacity} seats free`;
