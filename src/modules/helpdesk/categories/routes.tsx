import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { CategoriesPage } from "./pages/lazy";

/* helpdesk/categories: the categories and their handlers (HD-06) */
export const routes: RouteObject[] = [
  {
    path: "/helpdesk/categories",
    element: (
      <RequirePermission permission="helpdesk.categories.manage">
        <CategoriesPage />
      </RequirePermission>
    )
  }
];
