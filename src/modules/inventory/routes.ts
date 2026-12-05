import type { RouteObject } from "react-router-dom";
import { routes as activityRoutes } from "./activity/routes";
import { routes as categoryRoutes } from "./categories/routes";
import { routes as itemRoutes } from "./items/routes";
import { routes as reportRoutes } from "./reports/routes";
import { routes as stockRoutes } from "./stock/routes";
import { routes as vendorRoutes } from "./vendors/routes";

/* Routes of the inventory module (its submodules add theirs here) */
export const routes: RouteObject[] = [
  ...itemRoutes,
  ...stockRoutes,
  ...reportRoutes,
  ...vendorRoutes,
  ...categoryRoutes,
  ...activityRoutes
];
