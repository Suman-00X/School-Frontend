import { Navigate, useParams } from "react-router-dom";

/* The spec's path for one route's roster opens the roster page on that route */
export function RouteRosterRedirect() {
  const { routeId = "" } = useParams();
  return <Navigate to={`/transport/rosters?routeId=${encodeURIComponent(routeId)}`} replace />;
}
