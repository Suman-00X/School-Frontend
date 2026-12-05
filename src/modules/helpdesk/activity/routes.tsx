import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { HelpdeskActivityPage } from "./pages/lazy";

/* helpdesk activity log (HD-07, MA-01): ADMIN only */
export const routes: RouteObject[] = [
  {
    path: "/helpdesk/activity",
    element: (
      <RequirePermission permission="helpdesk.activity.read">
        <HelpdeskActivityPage />
      </RequirePermission>
    )
  }
];
