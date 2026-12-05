import { RequestTimeoutError } from "./errors";

/* How long a call may wait for the server before it fails with RequestTimeoutError, instead of
   spinning forever on a stalled network or server. Set in the build's environment:
   VITE_API_TIMEOUT_MS       ordinary calls (default 30 s)
   VITE_API_LONG_TIMEOUT_MS  uploads, generated files (PDFs, exports) and the heavy jobs that
                             answer when done (timetable generation, payroll runs; default 120 s)
   Nothing is retried here: a read is retried by the query layer, a write never automatically. */

const ms = (value: unknown, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/* (env is optional so the unit tests can load this module outside Vite) */
export const REQUEST_TIMEOUT_MS = ms(import.meta.env?.VITE_API_TIMEOUT_MS, 30_000);
export const LONG_REQUEST_TIMEOUT_MS = ms(import.meta.env?.VITE_API_LONG_TIMEOUT_MS, 120_000);

/* A signal that aborts when the caller's does, or when the time is up. The time covers the whole
   call, the response body included. AbortController + setTimeout rather than AbortSignal.any /
   AbortSignal.timeout, which older phones' browsers lack. */
export function deadline(method: string, timeoutMs: number, outer?: AbortSignal) {
  const ctrl = new AbortController();
  let expired = false;
  const timer = setTimeout(() => {
    expired = true;
    ctrl.abort(new RequestTimeoutError(method));
  }, timeoutMs);
  const follow = () => {
    clearTimeout(timer);
    ctrl.abort(outer?.reason);
  };
  if (outer?.aborted) follow();
  else outer?.addEventListener("abort", follow, { once: true });
  return {
    signal: ctrl.signal,
    /* What to throw for an error raised while the call ran: the timeout if it was the timeout */
    explain: (err: unknown) =>
      expired && !(err instanceof RequestTimeoutError) ? new RequestTimeoutError(method) : err
  };
}
