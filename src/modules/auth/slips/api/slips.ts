import { api } from "@/common/api";
import type { LoginResult } from "@/common/auth";
import type { ApiBody } from "@/common/api/contract";

/* POST /auth/sign-in-slips (AUD-013): the codes are in this answer only */
export type Slip = { userId: string; name: string; role: string; username: string; code: string; expiresAt: string };
export type SlipSkip = { userId: string; name: string; reason: string };
export type SlipBatch = {
  school: { name: string | null; code: string | null };
  signInUrl: string;
  slips: Slip[];
  skipped: SlipSkip[];
};

/* 1 to 200 accounts at a time (students and parents) */
export const SLIP_BATCH_MAX = 200;

/* reissue: also for accounts that already have a password (it is replaced when the slip is used) */
type SlipsInput = ApiBody<"/auth/sign-in-slips", "post">;
export const issueSlips = (userIds: SlipsInput["userIds"], reissue = false) =>
  api.post<SlipBatch>("/auth/sign-in-slips", { userIds, reissue } satisfies SlipsInput);

/* Skipped only because the account already has a password: these can be issued again with reissue */
export const hasPasswordSkip = (s: SlipSkip) => /already has a password/i.test(s.reason);

/* Public: spend a slip and set the first password -> signed in */
export const firstSignIn = (body: ApiBody<"/auth/first-sign-in", "post">) =>
  api.post<LoginResult>("/auth/first-sign-in", body, { auth: false });

/* "ab12cd34" / "AB12 CD34" -> "AB12-CD34" as it is typed (the server accepts any case, dash optional) */
export const formatSlipCode = (typed: string) => {
  const chars = typed
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
  return chars.length > 4 ? `${chars.slice(0, 4)}-${chars.slice(4)}` : chars;
};
