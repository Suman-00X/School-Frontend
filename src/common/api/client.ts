import { ApiError, errorFromResponse, isTimeoutError, toApiError } from "./errors";
import { assertSafePath } from "./paths";
import { sessionStore, type Session } from "./session";
import { deadline, LONG_REQUEST_TIMEOUT_MS, REQUEST_TIMEOUT_MS } from "./timeout";

/* One client for the whole app: base URL, bearer token, token refresh,
   the academic-year header and the response envelope live here only. The access token is in
   memory (session.ts); the refresh token is an httpOnly cookie only the API sees (AUD-044). */

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api/v1";

export type ListMeta = { page: number; limit: number; total: number; totalPages: number };

export type ApiResponse<T> = { data: T; meta?: ListMeta; message: string };

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue | QueryValue[]>;

export type RequestOptions = {
  query?: Query;
  body?: unknown;
  form?: FormData;
  /* false for the public endpoints (sign-in, password links) */
  auth?: boolean;
  /* Overrides the header's year for this call; null sends no year */
  academicYearId?: string | null;
  signal?: AbortSignal;
  /* How long to wait for the answer (default REQUEST_TIMEOUT_MS; see timeout.ts) */
  timeoutMs?: number;
  /* Extra request headers (e.g. Idempotency-Key on money-moving writes) */
  headers?: Record<string, string>;
  /* Optimistic concurrency: the edited record's `updatedAt` as it was read, sent as If-Match.
     The API answers 409 VERSION_CONFLICT (isVersionConflict) when someone changed it since. */
  version?: string | null;
};

/* ---- events the session layer listens to ---- */

type ClientEvent =
  | { type: "session-ended"; message?: string }
  | { type: "forbidden" }
  /* The refresh was turned away for now (429/503) and is being retried: busy while it waits */
  | { type: "refresh-busy"; busy: boolean };
const listeners = new Set<(e: ClientEvent) => void>();
export const onClientEvent = (fn: (e: ClientEvent) => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const emit = (e: ClientEvent) => listeners.forEach(fn => fn(e));

/* Signed out (or the session ended): forget the token and the device's traces */
export function endSession(message?: string) {
  sessionStore.forgetDevice();
  emit({ type: "session-ended", message });
}

/* ---- academic year (set by the year switcher) ---- */

let academicYearId: string | null = null;
export const setAcademicYearHeader = (id: string | null) => {
  academicYearId = id;
};

/* ---- headers a module adds to its own paths (signed-in calls only) ---- */

/* A provider returns the headers for a path, or nothing. The request's own headers win. */
export type HeaderProvider = (path: string) => Record<string, string> | undefined;
const headerProviders = new Set<HeaderProvider>();
export const addHeaderProvider = (fn: HeaderProvider) => {
  headerProviders.add(fn);
  return () => void headerProviders.delete(fn);
};

/* ---- token refresh: one at a time across every tab ---- */

const SESSION_ENDED = "Your session has ended. Please sign in again.";

/* The browser flow (AUD-044): the API keeps the refresh token in an httpOnly cookie sent only
   to /auth/refresh, and asks for this header wherever the cookie is used (CSRF) */
const COOKIE_MODE = { "X-Session-Cookie": "1" };

/* The body of a session answer (sign-in, refresh) */
export type SessionAnswer = {
  accessToken: string;
  expiresIn: number;
  idleTimeoutMinutes?: number;
  user: Session["user"];
  school?: Session["school"];
};

/* Session from an answer, keeping what the answer leaves out from the current one */
export const sessionFrom = (d: SessionAnswer, current: Session | null = null): Session => ({
  accessToken: d.accessToken,
  accessExpiresAt: Date.now() + d.expiresIn * 1000,
  refreshedAt: Date.now(),
  idleTimeoutMinutes: d.idleTimeoutMinutes ?? current?.idleTimeoutMinutes ?? 0,
  user: { ...current?.user, ...d.user } as Session["user"],
  school: d.school ?? current?.school ?? { id: "", name: "", code: "" }
});

let inflight: Promise<boolean> | null = null;

const withLock = <T>(fn: () => Promise<T>): Promise<T> =>
  typeof navigator !== "undefined" && navigator.locks?.request
    ? (navigator.locks.request("school-session-refresh", fn) as Promise<T>)
    : fn();

const postRefresh = (body: Record<string, string>) => {
  const limit = deadline("POST", REQUEST_TIMEOUT_MS);
  return fetch(`${BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...COOKIE_MODE },
    credentials: "include",
    body: JSON.stringify(body),
    signal: limit.signal
  }).catch(err => {
    throw limit.explain(err);
  });
};

/* Turned away for now (rate limit, API busy): the session is kept and the refresh is tried again,
   after the answer's Retry-After (else 1, 2, 4… s), at most REFRESH_RETRIES times */
const BUSY_STATUSES = new Set([429, 503]);
export const REFRESH_RETRIES = 4;
const RETRY_MAX_WAIT_MS = 30_000;
/* The "retrying" notice shows only when the wait is long enough to notice */
const BUSY_NOTICE_AFTER_MS = 1_500;

/* How long to wait before retry number `attempt` (0-based): Retry-After in seconds or as a date */
export function retryDelayMs(retryAfter: string | null, attempt: number, now = Date.now()): number {
  const backoff = 1000 * 2 ** attempt;
  let wait = backoff;
  if (retryAfter) {
    const seconds = Number(retryAfter);
    const at = Date.parse(retryAfter);
    if (retryAfter.trim() !== "" && Number.isFinite(seconds)) wait = seconds * 1000;
    else if (Number.isFinite(at)) wait = at - now;
  }
  return Math.min(RETRY_MAX_WAIT_MS, Math.max(500, wait));
}

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/* A new access token from the refresh cookie. Returns true when this page has a usable
   access token afterwards. Only a refused token (400 none or malformed, 401, 403) ends the
   session, saying why; a 429/503 is waited out (above), and anything else is thrown with the
   session kept. A token an older version left in localStorage is sent once instead, and the
   API moves it into the cookie: from then on the device counts as signed in. */
function refreshSession(): Promise<boolean> {
  if (inflight) return inflight;
  let busyTimer: ReturnType<typeof setTimeout> | undefined;
  let busyShown = false;
  inflight = withLock(async () => {
    const legacy = sessionStore.takeLegacyRefreshToken();
    let body: Record<string, string> = legacy ? { refreshToken: legacy } : {};
    let replaced = false;
    let busyRetries = 0;
    for (;;) {
      const res = await postRefresh(body);
      const json = await res.json().catch(() => null);
      if (res.ok) {
        sessionStore.set(sessionFrom(json.data as SessionAnswer, sessionStore.get()));
        if (legacy) {
          /* The handed-over session is in the cookie now: the next reload tries it, other tabs hear of it */
          sessionStore.markSignedIn();
          const code = sessionStore.get()?.school.code;
          if (code) sessionStore.lastSchoolCode = code;
        }
        return true;
      }
      const message: string | undefined = json?.message;
      /* Two tabs at once: the other one's rotation wins; with the newest cookie, try once more */
      if (res.status === 401 && message && /just replaced/i.test(message) && !replaced) {
        replaced = true;
        body = {};
        continue;
      }
      if (BUSY_STATUSES.has(res.status) && busyRetries < REFRESH_RETRIES) {
        busyTimer ??= setTimeout(() => {
          busyShown = true;
          emit({ type: "refresh-busy", busy: true });
        }, BUSY_NOTICE_AFTER_MS);
        await pause(retryDelayMs(res.headers.get("Retry-After"), busyRetries++));
        continue;
      }
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        /* 401/403 explain why (signed out elsewhere, password changed, inactivity); a 400 is no usable token */
        endSession(res.status === 400 ? SESSION_ENDED : (message ?? SESSION_ENDED));
        return false;
      }
      throw toApiError(res, json);
    }
  }).finally(() => {
    inflight = null;
    clearTimeout(busyTimer);
    if (busyShown) emit({ type: "refresh-busy", busy: false });
  });
  return inflight;
}

/* After a reload: is this device still signed in? (one refresh from the cookie) */
export async function restoreSession(): Promise<boolean> {
  if (sessionStore.get()) return true;
  if (!sessionStore.maybeSignedIn()) return false;
  return refreshSession();
}

/* Refresh shortly before the access token expires */
async function ensureFresh() {
  const s = sessionStore.get();
  if (s && s.accessExpiresAt - Date.now() < 30_000) await refreshSession();
}

/* While the person is active, refresh now and then (every third of the inactivity limit), so the
   API never ends a session that is in use as unused (AUD-128) */
export function keepSessionAlive() {
  const s = sessionStore.get();
  if (!s || !s.idleTimeoutMinutes) return;
  if (Date.now() - s.refreshedAt > (s.idleTimeoutMinutes * 60_000) / 3) void refreshSession().catch(() => undefined);
}

/* Sign out this device: the API ends the session the cookie names and clears the cookie.
   Signing out locally is what matters, so a failure here is ignored. */
export async function signOutDevice(message?: string) {
  /* No call from this page uses the session from now on */
  sessionStore.clear();
  const limit = deadline("DELETE", REQUEST_TIMEOUT_MS);
  try {
    await fetch(`${BASE}/auth/refresh`, {
      method: "DELETE",
      headers: { Accept: "application/json", ...COOKIE_MODE },
      credentials: "include",
      signal: limit.signal
    });
  } catch {
    /* offline or the API is down: the cookie's session ends at its idle limit or expiry */
  }
  endSession(message);
}

/* ---- requests ---- */

/* The path is checked (paths.ts): a route param can never point the call at another endpoint */
export function buildUrl(path: string, query?: Query) {
  const url = new URL(BASE + assertSafePath(path), window.location.origin);
  if (query)
    for (const [key, value] of Object.entries(query)) {
      const values = Array.isArray(value) ? value : [value];
      for (const v of values) if (v !== undefined && v !== null && v !== "") url.searchParams.append(key, String(v));
    }
  return url.toString();
}

/* Every call has a time limit (timeout.ts): past it the call fails with RequestTimeoutError */
async function send(method: string, path: string, opts: RequestOptions): Promise<Response> {
  const limit = deadline(method, opts.timeoutMs ?? REQUEST_TIMEOUT_MS, opts.signal);
  try {
    return await sendOnce(method, path, { ...opts, signal: limit.signal });
  } catch (err) {
    throw limit.explain(err);
  }
}

async function sendOnce(method: string, path: string, opts: RequestOptions): Promise<Response> {
  const auth = opts.auth !== false;
  const doFetch = () => {
    const provided: Record<string, string> = {};
    if (auth) for (const provide of headerProviders) Object.assign(provided, provide(path));
    const headers: Record<string, string> = { Accept: "application/json", ...provided, ...opts.headers };
    if (opts.version) headers["If-Match"] = `"${opts.version}"`;
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    const session = sessionStore.get();
    if (auth && session) headers.Authorization = `Bearer ${session.accessToken}`;
    const year = opts.academicYearId === undefined ? academicYearId : opts.academicYearId;
    if (auth && year) headers["X-Academic-Year-Id"] = year;
    /* Public calls (sign-in steps) ask for the refresh token as a cookie, never in the body */
    if (!auth) Object.assign(headers, COOKIE_MODE);
    return fetch(buildUrl(path, opts.query), {
      method,
      headers,
      ...(!auth && { credentials: "include" as const }),
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
      signal: opts.signal
    });
  };

  if (!auth) return doFetch();

  await ensureFresh();
  /* The refresh just ended the session (and said why): don't send a call without a token */
  if (!sessionStore.get()) throw new ApiError({ status: 401, code: "UNAUTHORIZED", message: SESSION_ENDED });
  let res = await doFetch();
  if (res.status === 401) {
    if (!sessionStore.get()) {
      endSession(SESSION_ENDED);
      return res;
    }
    if (await refreshSession()) {
      res = await doFetch();
      /* Still 401 after a good refresh: signed out remotely, password changed, deactivated */
      if (res.status === 401) {
        const err = await errorFromResponse(res.clone());
        endSession(err.message);
      }
    }
  }
  if (res.status === 403) {
    /* The school was suspended by the platform: every call would say so; sign out with its message */
    const err = await errorFromResponse(res.clone());
    if (err.code === "SCHOOL_SUSPENDED") endSession(err.message);
    else emit({ type: "forbidden" });
  }
  return res;
}

export async function request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<ApiResponse<T>> {
  const res = await send(method, path, opts);
  if (res.status === 204) return { data: undefined as T, message: "" };
  /* An unreadable body counts as none, unless the time ran out while reading it */
  const json = await res.json().catch(err => {
    if (isTimeoutError(err)) throw err;
    return null;
  });
  if (!res.ok) throw toApiError(res, json);
  return { data: json?.data as T, meta: json?.meta, message: json?.message ?? "" };
}

/* The file name from Content-Disposition, else the fallback */
function fileNameOf(res: Response, fallback: string) {
  const cd = res.headers.get("Content-Disposition") ?? "";
  const star = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  if (star) return decodeURIComponent(star[1]);
  const plain = /filename="?([^";]+)"?/i.exec(cd);
  return plain ? decodeSafely(plain[1]) : fallback;
}

/* Some exports send a percent-encoded plain filename ("Results%20Term%201.xlsx") */
function decodeSafely(name: string) {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const api = {
  get: <T>(path: string, query?: Query, opts?: RequestOptions) => request<T>("GET", path, { ...opts, query }),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("POST", path, { ...opts, body }),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PATCH", path, { ...opts, body }),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("PUT", path, { ...opts, body }),
  delete: <T>(path: string, opts?: RequestOptions) => request<T>("DELETE", path, opts),
  /* multipart/form-data; the file goes in the "file" field */
  upload: <T>(path: string, form: FormData, opts?: RequestOptions & { method?: "POST" | "PUT" }) =>
    request<T>(opts?.method ?? "POST", path, { timeoutMs: LONG_REQUEST_TIMEOUT_MS, ...opts, form }),

  /* Generated files (PDFs, exports, templates) need the bearer token, so fetch then save */
  async download(path: string, query?: Query, fallbackName = "download") {
    const res = await send("GET", path, { query, timeoutMs: LONG_REQUEST_TIMEOUT_MS });
    if (!res.ok) throw await errorFromResponse(res);
    saveBlob(await res.blob(), fileNameOf(res, fallbackName));
  },

  /* A generated file to show rather than save (a PDF opened in a new tab); POST sends a body */
  async blob(method: "GET" | "POST", path: string, opts: { query?: Query; body?: unknown } = {}) {
    const res = await send(method, path, { timeoutMs: LONG_REQUEST_TIMEOUT_MS, ...opts });
    if (!res.ok) throw await errorFromResponse(res);
    return { blob: await res.blob(), fileName: fileNameOf(res, "download") };
  }
};

export { ApiError };
