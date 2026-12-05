import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { BehaviourPage } from "./pages/lazy";

/* Routes inside the signed-in app shell */
export const routes: RouteObject[] = [
  {
    path: "/academics/behaviour",
    element: (
      <RequirePermission permission="academics.behaviourRemarks.read">
        <BehaviourPage />
      </RequirePermission>
    )
  }
];
