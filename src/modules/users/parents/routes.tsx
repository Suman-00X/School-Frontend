import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { ParentsListPage, NewParentPage } from "./pages/lazy";

/* List and create pages: shown inside User Management (Admin), with its side list */
export const listRoutes: RouteObject[] = [
  {
    path: "/users/parents",
    element: (
      <RequirePermission permission="users.parents.read">
        <ParentsListPage />
      </RequirePermission>
    )
  },
  {
    path: "/users/parents/new",
    element: (
      <RequirePermission permission="users.parents.create">
        <NewParentPage />
      </RequirePermission>
    )
  }
];

/* A parent opens in a drawer on the list: no record page */
export const routes: RouteObject[] = [];
