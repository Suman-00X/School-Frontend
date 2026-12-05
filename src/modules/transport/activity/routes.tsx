import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { TransportActivityPage } from "./pages/lazy";

export const routes: RouteObject[] = [
  {
    path: "/transport/activity",
    element: (
      <RequirePermission permission="transport.activity.read">
        <TransportActivityPage />
      </RequirePermission>
    )
  }
];
