import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { GENERATE_TIMETABLE_PATH } from "./api/scheduling";
import { ClassTimetableGeneratorPage } from "./pages/lazy";

/* Inside Academics › Setup › Calendar, next to Timetables (mounted by the timetable submodule's routes) */
export const routes: RouteObject[] = [
  {
    path: GENERATE_TIMETABLE_PATH,
    element: (
      <RequirePermission permission="academics.scheduling.read">
        <ClassTimetableGeneratorPage />
      </RequirePermission>
    )
  }
];
