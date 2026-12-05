import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { InstallmentPlansPage, PlanAssignmentsPage } from "./pages/lazy";

/* Inside Finance › Setup (side list) */
export const routes: RouteObject[] = [
  {
    path: "/finance/installment-plans",
    element: (
      <RequirePermission permission="finance.installmentPlans.read">
        <InstallmentPlansPage />
      </RequirePermission>
    )
  },
  {
    path: "/finance/plan-assignments",
    element: (
      <RequirePermission permission="finance.installmentPlans.read">
        <PlanAssignmentsPage />
      </RequirePermission>
    )
  }
];
