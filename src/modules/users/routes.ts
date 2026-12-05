import type { RouteObject } from "react-router-dom";
import { listRoutes as accountLists, routes as accountRoutes } from "./accounts/routes";
import { listRoutes as studentLists, routes as studentRoutes } from "./students/routes";
import { listRoutes as parentLists, routes as parentRoutes } from "./parents/routes";
import { listRoutes as teacherLists, routes as teacherRoutes } from "./teachers/routes";
import { listRoutes as staffLists, routes as staffRoutes } from "./staff/routes";
import { listRoutes as activityLists } from "./activity/routes";

/* The lists of User Management (Admin › User Management), shown with its side list */
export const listRoutes: RouteObject[] = [
  ...accountLists,
  ...studentLists,
  ...parentLists,
  ...teacherLists,
  ...staffLists,
  ...activityLists
];
/* Record and create pages */
export const routes: RouteObject[] = [
  ...studentRoutes,
  ...parentRoutes,
  ...teacherRoutes,
  ...staffRoutes,
  ...accountRoutes
];

/* The layout of User Management's lists (with its side list) */
export { UserManagementLayout } from "./shared/components/UserManagementLayout";
