import { isApiError } from "@/common/api";

/* A short line for a card that failed on its own (the rest of the page still works) */
export function cardErrorText(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 404 && /enrollment/i.test(error.message)) return "Not enrolled this year.";
    if (error.status === 422 && /academic year/i.test(error.message)) return "The school has not set up this year yet.";
    if (error.status === 403) return "You don't have access to this.";
    if (error.status < 500) return error.message;
  }
  return "Couldn't load this. Try again later.";
}
