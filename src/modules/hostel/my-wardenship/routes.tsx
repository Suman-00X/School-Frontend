import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { MyResidentsPage } from "./pages/lazy";

export const routes: RouteObject[] = [
  {
    path: "/hostel/my-residents",
    element: (
      <RequirePermission permission="hostel.myWardenship.read">
        <MyResidentsPage />
      </RequirePermission>
    )
  }
];
