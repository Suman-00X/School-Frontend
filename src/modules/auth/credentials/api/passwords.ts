import { api } from "@/common/api";
import type { ApiBody } from "@/common/api/contract";

/* Public: always 202 with the same message, whether or not the account exists.
   Without a school code, every school with this email sends its own link. */
export const requestPasswordReset = (body: ApiBody<"/auth/password-reset-requests", "post">) =>
  api.post<null>("/auth/password-reset-requests", body, { auth: false });

/* Public: spends a reset or invitation link (the token says which) */
export const resetPassword = (body: ApiBody<"/auth/password-resets", "post">) =>
  api.post<null>("/auth/password-resets", body, { auth: false });

/* Signed in: other devices are signed out */
export const changePassword = (body: ApiBody<"/auth/password", "patch">) =>
  api.patch<null>("/auth/password", body);
