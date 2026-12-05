/* `current`: on 409 VERSION_CONFLICT, the record as it is now (null when it is gone) */
/* `reason` / `userId`: a machine-readable cause, e.g. PARENT_PHONE_TAKEN with the parent's account */
export type ErrorDetail = {
  location?: string;
  field: string;
  message: string;
  current?: unknown;
  reason?: string;
  userId?: string;
};

/* Every non-2xx response from the API, with the backend's error envelope */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetail[];
  readonly requestId?: string;
  /* seconds, from Retry-After on 429 */
  readonly retryAfter?: number;

  constructor(init: {
    status: number;
    code: string;
    message: string;
    details?: ErrorDetail[];
    requestId?: string;
    retryAfter?: number;
  }) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? [];
    this.requestId = init.requestId;
    this.retryAfter = init.retryAfter;
  }

  get isValidation() {
    return this.code === "VALIDATION_ERROR";
  }

  /* { "user.email": "must be a valid email" } — the first message per field */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const d of this.details) if (d.field && !out[d.field]) out[d.field] = d.message;
    return out;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/* 409: someone else saved the record after it was read here (the version sent was stale) */
export const isVersionConflict = (e: unknown): e is ApiError => isApiError(e) && e.code === "VERSION_CONFLICT";

/* The server gave no answer within the client's time limit (api/timeout.ts). A write may still
   have been applied, so its message says to check before trying again. */
export class RequestTimeoutError extends Error {
  readonly write: boolean;

  constructor(method: string) {
    const write = method.toUpperCase() !== "GET";
    super(
      write
        ? "The server didn't answer in time, so your change may or may not have been saved. Check before trying again."
        : "The server took too long to answer. Please try again."
    );
    this.name = "RequestTimeoutError";
    this.write = write;
  }
}

export const isTimeoutError = (e: unknown): e is RequestTimeoutError => e instanceof RequestTimeoutError;

/* The browser knows it has no network (flight mode, no signal) */
export const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/* fetch() failed before any answer: offline, DNS, refused connection, CORS */
export const isNetworkError = (e: unknown) => e instanceof TypeError;

export const MESSAGES = {
  generic: "Something went wrong. Please try again.",
  offline: "You're offline. Check your connection and try again.",
  unreachable: "Can't reach the server. Check your connection and try again.",
  /* Forms keep what was typed, and useApiMutation reloads the record behind them */
  versionConflict:
    "Someone else changed this record while you were editing it, so your changes were not saved. Your edits are still here: save again to apply them over the latest version, or cancel to see what changed."
};

/* A message fit to show a person, whatever was thrown: the API's own words for 4xx, never the
   server's text for 5xx, and the cause for network failures and timeouts */
export function errorMessage(e: unknown): string {
  if (isApiError(e)) {
    if (e.status === 403) return e.message || "You don't have access to this.";
    /* One record's form (registers and mark grids have their own wording, which names them) */
    if (isVersionConflict(e) && /^Someone else changed this record/.test(e.message)) return MESSAGES.versionConflict;
    /* A short reference support can find in the server's logs (request ids start with it) */
    if (e.status >= 500) return MESSAGES.generic + (e.requestId ? ` (Reference ${e.requestId.slice(0, 8)})` : "");
    return e.message;
  }
  if (isTimeoutError(e)) return e.message;
  if (isNetworkError(e)) return isOffline() ? MESSAGES.offline : MESSAGES.unreachable;
  return MESSAGES.generic;
}

export async function errorFromResponse(res: Response): Promise<ApiError> {
  const json = await res.json().catch(() => null);
  return toApiError(res, json);
}

export function toApiError(res: Response, json: unknown): ApiError {
  const body = (json ?? {}) as {
    message?: string;
    error?: { code?: string; requestId?: string; details?: ErrorDetail[] };
  };
  const retry = Number(res.headers.get("Retry-After"));
  return new ApiError({
    status: res.status,
    code: body.error?.code ?? (res.status >= 500 ? "INTERNAL_ERROR" : "HTTP_" + res.status),
    message: body.message ?? res.statusText ?? "Request failed",
    details: body.error?.details,
    requestId: body.error?.requestId ?? res.headers.get("X-Request-Id") ?? undefined,
    retryAfter: Number.isFinite(retry) && retry > 0 ? retry : undefined
  });
}
