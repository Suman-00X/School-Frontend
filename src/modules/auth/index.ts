import type { RouteObject } from "react-router-dom";
import { routes as sessionRoutes } from "./sessions";
import { linkRoutes as passwordLinkRoutes, routes as credentialRoutes } from "./credentials";
import { routes as myAccountRoutes } from "./my-account";
import { linkRoutes as slipLinkRoutes } from "./slips";

/* Sign-in and forgot password: not signed in */
export const publicRoutes: RouteObject[] = [...sessionRoutes, ...credentialRoutes];
/* Reset and invitation links, and the first sign-in slip's page: no session needed, but a
   signed-in person may open them too */
export const linkRoutes: RouteObject[] = [...passwordLinkRoutes, ...slipLinkRoutes];
/* Inside the app shell */
export const routes: RouteObject[] = [...myAccountRoutes];

/* Used by other modules */
export { InviteButton } from "./credentials/components/InviteButton";
export { SignInMethodsCard } from "./credentials/components/SignInMethodsCard";
export { SlipsButton } from "./slips/components/SlipsButton";
export { sendInvitations, type InvitationResult } from "./credentials/api/invitations";
