import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { RosterPage } from "./pages/lazy";
import { RouteRosterRedirect } from "./components/RouteRosterRedirect";

export const routes: RouteObject[] = [
  {
    path: "/transport/rosters",
    element: (
      <RequirePermission permission="transport.roster.read">
        <RosterPage />
      </RequirePermission>
    )
  },
  { path: "/transport/routes/:routeId/roster", element: <RouteRosterRedirect /> }
];
