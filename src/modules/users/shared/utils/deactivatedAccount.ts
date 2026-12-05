import { isApiError } from "@/common/api";

type DeactivatedDetail = { reason?: string; userId?: string; role?: string };

/* A 409 because the email belongs to a deactivated account (the API names it): its id, or null */
export const deactivatedAccountOf = (error: unknown): string | null => {
  if (!isApiError(error) || error.status !== 409) return null;
  const detail = error.details.find(d => (d as DeactivatedDetail).reason === "DEACTIVATED_ACCOUNT") as
    DeactivatedDetail | undefined;
  return detail?.userId ?? null;
};
