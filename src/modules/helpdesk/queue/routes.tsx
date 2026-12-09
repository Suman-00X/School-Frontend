import { Navigate, type RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { QueuePage, TicketPage } from "./pages/lazy";

/* helpdesk/queue: the handlers' queue (HD-03) and one ticket (HD-04) under /helpdesk/tickets */
export const routes: RouteObject[] = [
  {
    path: "/helpdesk/queue",
    element: (
      <RequirePermission permission="helpdesk.tickets.handle">
        <QueuePage />
      </RequirePermission>
    )
  },
  /* No list of its own: the queue is the list of tickets (U14) */
  { path: "/helpdesk/tickets", element: <Navigate to="/helpdesk/queue" replace /> },
  {
    path: "/helpdesk/tickets/:ticketId",
    element: (
      <RequirePermission permission="helpdesk.tickets.handle">
        <TicketPage />
      </RequirePermission>
    )
  }
];
