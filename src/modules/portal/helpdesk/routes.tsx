import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { HelpdeskPage, HelpdeskTicketPage } from "./pages/lazy";

/* Inside the portal layout: the person's tickets and one ticket (PO-16) */
export const childRoutes: RouteObject[] = [
  {
    path: "helpdesk",
    element: (
      <RequirePermission permission="portal.helpdesk.raise">
        <HelpdeskPage />
      </RequirePermission>
    )
  },
  {
    path: "helpdesk/:ticketId",
    element: (
      <RequirePermission permission="portal.helpdesk.raise">
        <HelpdeskTicketPage />
      </RequirePermission>
    )
  }
];
