import { api, segment } from "@/common/api";
import { useApiList } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const VEHICLES_PATH = "/transport/vehicles";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /transport/vehicles rows (and …/:vehicleId), with the route each one serves */
export type Vehicle = Schemas["TransportVehicle"];

/* A compliance document expiring within the asked window (30 days when none is asked) */
export type ExpiringDocument = Vehicle["expiringDocuments"][number];

/* The route a vehicle serves (at most one) */
export type VehicleRoute = NonNullable<Vehicle["route"]>;

export type VehicleDetail = Vehicle;

export type VehicleInput = ApiBody<"/transport/vehicles", "post">;
export type VehicleChanges = ApiBody<"/transport/vehicles/{vehicleId}", "patch">;

export const createVehicle = (body: VehicleInput) => api.post<VehicleDetail>(VEHICLES_PATH, body);

export const updateVehicle = ({ id, ...body }: VehicleChanges & { id: string }) =>
  api.patch<VehicleDetail>(`${VEHICLES_PATH}/${segment(id)}`, body);

export const removeVehicle = (id: string) => api.delete<unknown>(`${VEHICLES_PATH}/${segment(id)}`);

export const vehicleName = (v: Pick<Vehicle, "registrationNumber" | "make" | "model">) =>
  [v.make, v.model].filter(Boolean).join(" ") || v.registrationNumber;

/* Every vehicle (a school runs a handful): for pickers and filters */
export function useAllVehicles(enabled = true) {
  return useApiList<Vehicle>(VEHICLES_PATH, { limit: 100 }, { enabled });
}
