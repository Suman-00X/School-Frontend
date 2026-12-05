/* The auth module's public API for other modules (its pages: ./routes.ts) */
/* Used by other modules */
export { InviteButton } from "./credentials/components/InviteButton";
export { SignInMethodsCard } from "./credentials/components/SignInMethodsCard";
export { SlipsButton } from "./slips/components/SlipsButton";
export { sendInvitations, type InvitationResult } from "./credentials/api/invitations";
/* The sign-in pages' frame, also used by the admin console's sign-in */
export { AuthLayout } from "./shared/components/AuthLayout";
