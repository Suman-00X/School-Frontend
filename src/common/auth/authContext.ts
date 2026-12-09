import { createContext } from "react";
import type { Account, AccessView, Session } from "@/common/api";
import type { SchoolFormats } from "@/common/utils/format";

/* formats: how the school writes dates, times and amounts (D-90) */
export type Me = {
  role: string;
  account: Account;
  profile: Record<string, unknown> | null;
  formats?: SchoolFormats;
};

/* The body of POST /auth/login (and the other sign-in steps). The refresh token is not in it:
   the API sets it as an httpOnly cookie (AUD-044). */
export type LoginResult = {
  accessToken: string;
  expiresIn: number;
  /* Signed out after this many minutes without activity; 0: never */
  idleTimeoutMinutes?: number;
  user: Session["user"];
  school: Session["school"];
};

/* "error": signed in, but the profile could not be loaded (network or server error) */
export type Status = "loading" | "signedOut" | "ready" | "error";

export type AuthContextValue = {
  status: Status;
  session: Session | null;
  me: Me | null;
  access: AccessView | null;
  /* Why the last session ended (shown on the sign-in page) */
  endedMessage: string | null;
  bootError: unknown;
  /* Load the profile and access again (after a boot error) */
  retryBoot: () => void;
  can: (key: string) => boolean;
  canAny: (...keys: string[]) => boolean;
  isOwner: (module: string) => boolean;
  /* Is this module part of the school's plan? (core modules always are) */
  moduleOn: (module: string) => boolean;
  signIn: (result: LoginResult) => Promise<void>;
  signOut: () => Promise<void>;
  reloadAccess: () => Promise<void>;
  reloadMe: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
