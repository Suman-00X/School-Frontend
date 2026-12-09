import type { RouteObject } from "react-router-dom";
import { routes as hostelRoutes } from "./hostels/routes";
import { routes as allocationRoutes } from "./allocations/routes";
import { routes as resourceRoutes } from "./resources/routes";
import { routes as resourceAssignmentRoutes } from "./resource-assignments/routes";
import { routes as activityRoutes } from "./activity/routes";
import { routes as myWardenshipRoutes } from "./my-wardenship/routes";

/* Routes of the hostel module: HO-01 to HO-04, a warden's residents (HO-05) and its activity tab (MA-01). Rooms live inside a hostel's page. */
export const routes: RouteObject[] = [
  ...hostelRoutes,
  ...allocationRoutes,
  ...resourceRoutes,
  ...resourceAssignmentRoutes,
  ...activityRoutes,
  ...myWardenshipRoutes
];
