import type { RouteObject } from "react-router-dom";
import { routes as sessionRoutes } from "./sessions/routes";
import { linkRoutes as passwordLinkRoutes, routes as credentialRoutes } from "./credentials/routes";
import { routes as myAccountRoutes } from "./my-account/routes";
import { linkRoutes as slipLinkRoutes } from "./slips/routes";

/* Sign-in and forgot password: not signed in */
export const publicRoutes: RouteObject[] = [...sessionRoutes, ...credentialRoutes];
/* Reset and invitation links, and the first sign-in slip's page: no session needed, but a
   signed-in person may open them too */
export const linkRoutes: RouteObject[] = [...passwordLinkRoutes, ...slipLinkRoutes];
/* Inside the app shell */
export const routes: RouteObject[] = [...myAccountRoutes];
