import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { MyTicketPage, MyTicketsPage } from "./pages/lazy";

/* helpdesk/my-tickets: what an employee raised (HD-01) and one ticket (HD-02) */
export const routes: RouteObject[] = [
  {
    path: "/helpdesk/my-tickets",
    element: (
      <RequirePermission permission="helpdesk.tickets.raise">
        <MyTicketsPage />
      </RequirePermission>
    )
  },
  {
    path: "/helpdesk/my-tickets/:ticketId",
    element: (
      <RequirePermission permission="helpdesk.tickets.raise">
        <MyTicketPage />
      </RequirePermission>
    )
  }
];
