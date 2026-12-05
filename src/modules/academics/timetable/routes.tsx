import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { routes as schedulingRoutes } from "../scheduling/routes";
import { PeriodsPage, TimetablePage } from "./pages/lazy";

/* Inside Academics › Setup › Calendar (see shared/components/SetupLayout) */
export const routes: RouteObject[] = [
  {
    path: "/academics/periods",
    element: (
      <RequirePermission permission="academics.timetable.read">
        <PeriodsPage />
      </RequirePermission>
    )
  },
  {
    path: "/academics/timetable",
    element: (
      <RequirePermission permission="academics.timetable.read">
        <TimetablePage />
      </RequirePermission>
    )
  },
  /* AC-07b: generate a timetable (academics/scheduling) */
  ...schedulingRoutes
];
