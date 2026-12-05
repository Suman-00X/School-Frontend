import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { DashboardPage } from "./pages/lazy";

/* helpdesk/dashboard: the helpdesk's figures (HD-05) */
export const routes: RouteObject[] = [
  {
    path: "/helpdesk/dashboard",
    element: (
      <RequirePermission permission="helpdesk.reports.read">
        <DashboardPage />
      </RequirePermission>
    )
  }
];
