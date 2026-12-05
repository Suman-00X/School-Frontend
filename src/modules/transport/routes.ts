import type { RouteObject } from "react-router-dom";
import { routes as vehicleRoutes } from "./vehicles/routes";
import { routes as routeRoutes } from "./routes/routes";
import { routes as assignmentRoutes } from "./assignments/routes";
import { routes as rosterRoutes } from "./roster/routes";
import { routes as activityRoutes } from "./activity/routes";
import { routes as feeSlabRoutes } from "./fee-slabs/routes";

/* Routes of the transport module: TR-01 to TR-05 and its activity tab (MA-01) */
export const routes: RouteObject[] = [
  ...vehicleRoutes,
  ...routeRoutes,
  ...assignmentRoutes,
  ...rosterRoutes,
  ...activityRoutes,
  ...feeSlabRoutes
];
