import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { StaffListPage, NewStaffPage, StaffDetailPage } from "./pages/lazy";

/* List and create pages: shown inside User Management (Admin), with its side list */
export const listRoutes: RouteObject[] = [
  {
    path: "/users/staff",
    element: (
      <RequirePermission permission="users.staff.read">
        <StaffListPage />
      </RequirePermission>
    )
  },
  {
    path: "/users/staff/new",
    element: (
      <RequirePermission permission="users.staff.create">
        <NewStaffPage />
      </RequirePermission>
    )
  }
];

/* Record pages: full width, with a drill-in header */
export const routes: RouteObject[] = [
  {
    path: "/users/staff/:staffId",
    element: (
      <RequirePermission permission="users.staff.read">
        <StaffDetailPage />
      </RequirePermission>
    )
  }
];
