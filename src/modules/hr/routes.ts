import type { RouteObject } from "react-router-dom";
import { routes as activityRoutes } from "./activity/routes";
import { routes as leaveRoutes } from "./leaves/routes";
import { routes as payrollRoutes } from "./payroll/routes";
import { routes as staffAttendanceRoutes } from "./staff-attendance/routes";

/* Routes of the hr module (its submodules add theirs here) */
export const routes: RouteObject[] = [...staffAttendanceRoutes, ...leaveRoutes, ...payrollRoutes, ...activityRoutes];
