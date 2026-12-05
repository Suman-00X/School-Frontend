import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { SETUP_READERS } from "../shared/utils/setupReaders";
import { PolicyPage } from "./pages/lazy";

/* LB-01 Policy tab; inside Library › Setup. Everyone holds library.policy.read, so the page opens
   for library staff (any staff read key) and the policy's managers (SETUP_READERS). */

export const setupRoutes: RouteObject[] = [
  {
    path: "/library/policy",
    element: (
      <RequirePermission permission={SETUP_READERS}>
        <PolicyPage />
      </RequirePermission>
    )
  }
];
