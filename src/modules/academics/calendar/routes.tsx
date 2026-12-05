import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { CalendarPage } from "./pages/lazy";

/* Inside Academics › Setup (see shared/components/SetupLayout) */
export const routes: RouteObject[] = [
  {
    path: "/academics/calendar",
    element: (
      <RequirePermission permission="academics.calendar.read">
        <CalendarPage />
      </RequirePermission>
    )
  }
];
