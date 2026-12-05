import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { ConcessionsPage, ConcessionGrantsPage } from "./pages/lazy";

/* Inside Finance › Setup (side list) */
export const routes: RouteObject[] = [
  {
    path: "/finance/concessions",
    element: (
      <RequirePermission permission="finance.concessions.read">
        <ConcessionsPage />
      </RequirePermission>
    )
  },
  {
    path: "/finance/concession-grants",
    element: (
      <RequirePermission permission="finance.concessions.read">
        <ConcessionGrantsPage />
      </RequirePermission>
    )
  }
];
