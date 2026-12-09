import { api, segment } from "@/common/api";
import type { LoginResult } from "@/common/auth";
import type { ApiBody } from "@/common/api/contract";

/* No school code: the server finds the person's schools. schoolId picks one after "choose a school";
   schoolCode is used when a link names the school (reset and invitation links carry ?school=).
   Exactly one of email / username (families may have a school-issued username, AUD-013). */
export type LoginInput = Omit<ApiBody<"/auth/login", "post">, "email" | "username"> &
  ({ email: string; username?: never } | { username: string; email?: never });

/* What was typed in the one "Email or username" field: an "@" makes it an email */
export const identifierOf = (typed: string): { email: string } | { username: string } => {
  const value = typed.trim();
  return value.includes("@") ? { email: value } : { username: value.toLowerCase() };
};

/* The password was right in more than one school (200, no tokens yet) */
export type SchoolChoice = { id: string; name: string; code: string; role: string; logoUrl: string | null };
export type ChooseSchool = { chooseSchool: true; schools: SchoolChoice[] };

export const isChooseSchool = (r: LoginResult | ChooseSchool): r is ChooseSchool =>
  "chooseSchool" in r && r.chooseSchool;

/* A signed-in device (GET /auth/sessions) */
export type DeviceSession = {
  id: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  userAgent: string | null;
  ipAddress: string | null;
  current: boolean;
};

export const SESSIONS_PATH = "/auth/sessions";

export const login = (body: LoginInput) => api.post<LoginResult | ChooseSchool>("/auth/login", body, { auth: false });

/* ---- sign-in by mobile number (families, AUD-013) ---- */

/* 202 whether or not the number is known */
export type OtpRequested = { expiresInSeconds: number; resendAfterSeconds: number };

/* The number is used by several accounts (a parent and a child, or two schools): no session yet */
export type AccountChoice = {
  schoolId: string;
  schoolName: string;
  schoolCode: string;
  logoUrl: string | null;
  userId: string;
  firstName: string;
  lastName: string;
  role: string;
};
export type ChooseAccount = { chooseAccount: true; accounts: AccountChoice[] };

export const isChooseAccount = (r: LoginResult | ChooseAccount): r is ChooseAccount =>
  "chooseAccount" in r && r.chooseAccount;

export const requestOtp = (phone: ApiBody<"/auth/otp-requests", "post">["phone"]) =>
  api.post<OtpRequested>("/auth/otp-requests", { phone }, { auth: false });

/* After a "choose an account" answer, the same phone and code again with the account picked */
export const verifyOtp = (body: ApiBody<"/auth/otp-sessions", "post">) =>
  api.post<LoginResult | ChooseAccount>("/auth/otp-sessions", body, { auth: false });

/* An Indian mobile number as people write it (+91, 0, spaces, dashes): 10 digits starting 6-9.
   The server checks the same; this only keeps an obvious typo from costing a request. */
export const looksLikeIndianMobile = (typed: string) => {
  const digits = typed
    .replace(/[\s()-]/g, "")
    .replace(/^\+?91(?=\d{10}$)/, "")
    .replace(/^0(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits);
};

export const revokeSession = (sessionId: string) => api.delete<null>(`${SESSIONS_PATH}/${segment(sessionId)}`);
