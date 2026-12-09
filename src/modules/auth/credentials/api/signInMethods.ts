import { useApiGet } from "@/common/hooks";
import { segment } from "@/common/api";

/* GET /auth/sign-in-methods (own) and /auth/sign-in-methods/:userId (the office, AUD-013) */
export type SignInMethods = {
  userId: string;
  role: string;
  email: string | null;
  username: string | null;
  phone: string | null;
  hasPassword: boolean;
  methods: { emailPassword: boolean; usernamePassword: boolean; mobileCode: boolean };
  /* A student or parent with an Indian mobile number */
  phoneUsableForCode: boolean;
  /* Students only: may this student sign in at all (student setting, class, parents' consent) */
  studentLogin: null | { allowed: boolean; reason: string | null };
};

export const SIGN_IN_METHODS_PATH = "/auth/sign-in-methods";

/* No userId: my own */
export const useSignInMethods = (userId?: string, enabled = true) =>
  useApiGet<SignInMethods>(userId ? `${SIGN_IN_METHODS_PATH}/${segment(userId)}` : SIGN_IN_METHODS_PATH, undefined, {
    enabled
  });
