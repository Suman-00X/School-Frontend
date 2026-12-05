import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { StudentsListPage, AdmissionWizardPage, StudentProfilePage } from "./pages/lazy";

/* List and create pages: shown inside User Management (Admin), with its side list */
export const listRoutes: RouteObject[] = [
  {
    path: "/users/students",
    element: (
      <RequirePermission permission="users.students.read">
        <StudentsListPage />
      </RequirePermission>
    )
  },
  {
    path: "/users/students/new",
    element: (
      <RequirePermission permission="users.students.admit">
        <AdmissionWizardPage />
      </RequirePermission>
    )
  }
];

/* Record pages: full width, with a drill-in header */
export const routes: RouteObject[] = [
  {
    path: "/users/students/:studentId",
    element: (
      <RequirePermission permission="users.students.read">
        <StudentProfilePage />
      </RequirePermission>
    )
  }
];
