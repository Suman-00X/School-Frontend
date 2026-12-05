import type { RouteObject } from "react-router-dom";
import { setupRoutes as policyRoutes } from "./policy/routes";
import { setupRoutes as ruleRoutes } from "./circulation-rules/routes";
import { setupRoutes as closureRoutes } from "./closures/routes";
import { setupRoutes as activityRoutes } from "./activity/routes";
import { routes as bookRoutes } from "./books/routes";
import { routes as loanRoutes } from "./loans/routes";
import { routes as holdRoutes } from "./holds/routes";
import { routes as stockCheckRoutes } from "./stock-checks/routes";
import { routes as reportRoutes } from "./reports/routes";
import { setupArea } from "./shared/routes";

/* Routes of the library module (LB-01 to LB-08 and its activity tab) */
export const routes: RouteObject[] = [
  ...loanRoutes,
  ...holdRoutes,
  ...bookRoutes,
  ...stockCheckRoutes,
  ...reportRoutes,
  setupArea([...policyRoutes, ...ruleRoutes, ...closureRoutes, ...activityRoutes])
];
