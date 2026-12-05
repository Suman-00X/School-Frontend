import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { QueuePage, TicketPage } from "./pages/lazy";

/* helpdesk/queue: the handlers' queue (HD-03) and one ticket (HD-04) */
export const routes: RouteObject[] = [
  {
    path: "/helpdesk/queue",
    element: (
      <RequirePermission permission="helpdesk.tickets.handle">
        <QueuePage />
      </RequirePermission>
    )
  },
  {
    path: "/helpdesk/tickets/:ticketId",
    element: (
      <RequirePermission permission="helpdesk.tickets.handle">
        <TicketPage />
      </RequirePermission>
    )
  }
];
