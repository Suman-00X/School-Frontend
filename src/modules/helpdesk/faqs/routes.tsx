import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { FaqsPage } from "./pages/lazy";

/* helpdesk/faqs: the FAQs every employee reads, and Manage for helpdesk managers (HD-08) */
export const routes: RouteObject[] = [
  {
    path: "/helpdesk/faqs",
    element: (
      <RequirePermission permission="helpdesk.tickets.raise">
        <FaqsPage />
      </RequirePermission>
    )
  }
];
