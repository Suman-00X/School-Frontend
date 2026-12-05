import { type RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { AttendanceLayout } from "./components/AttendanceLayout";
import { LeaveRequestsPage } from "../student-leaves";
import { CoverPage, MissingRegistersPage, RegisterPage } from "./pages/lazy";

/* Routes inside the signed-in app shell. The "Attendance" header tab is a side list of
   sections; the attendance policy (/academics/attendance/policy) belongs to Setup. */
export const routes: RouteObject[] = [
  {
    path: "/academics/attendance",
    element: (
      <RequirePermission
        permission={[
          "academics.attendance.read",
          "academics.attendance.readMissingRegisters",
          "academics.studentLeaves.read"
        ]}
      >
        <AttendanceLayout />
      </RequirePermission>
    ),
    children: [
      {
        index: true,
        element: (
          <RequirePermission permission="academics.attendance.read">
            <RegisterPage />
          </RequirePermission>
        )
      },
      {
        path: "cover",
        element: (
          <RequirePermission permission={["academics.attendance.record", "academics.attendance.read"]}>
            <CoverPage />
          </RequirePermission>
        )
      },
      {
        path: "missing-registers",
        element: (
          <RequirePermission permission="academics.attendance.readMissingRegisters">
            <MissingRegistersPage />
          </RequirePermission>
        )
      },
      {
        path: "leave-requests",
        element: (
          <RequirePermission permission="academics.studentLeaves.read">
            <LeaveRequestsPage />
          </RequirePermission>
        )
      }
    ]
  }
];
