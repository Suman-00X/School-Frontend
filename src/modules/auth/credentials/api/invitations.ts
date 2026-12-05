import { api } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";

export type InvitationResult = {
  invited: string[];
  skipped: { userId: string; reason: string; email?: string }[];
};

/* POST /auth/invitations — up to 500 accounts; accounts that already have a password are skipped */
export const sendInvitations = (userIds: ApiBody<"/auth/invitations", "post">["userIds"]) =>
  api.post<InvitationResult>("/auth/invitations", { userIds });
