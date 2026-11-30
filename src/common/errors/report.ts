/* One place every unexpected client-side error goes through.
   Development: printed to the console. Production: handed to the reporter an error-reporting
   service registers with setErrorReporter() (Sentry, a POST to a client-error endpoint…);
   with none registered nothing leaves the browser. */

export type ErrorContext = { source: "route" | "app" | "window" | "chunk"; path?: string; [key: string]: unknown };
export type ErrorReporter = (error: unknown, context: ErrorContext) => void;

let reporter: ErrorReporter | null = null;

export function setErrorReporter(fn: ErrorReporter | null) {
  reporter = fn;
}

export function reportError(error: unknown, context: ErrorContext) {
  const ctx = { path: typeof window !== "undefined" ? window.location.pathname : undefined, ...context };
  if (import.meta.env.DEV) console.error(`[${ctx.source}]`, error, ctx);
  try {
    reporter?.(error, ctx);
  } catch {
    /* A broken reporter must never break the page */
  }
}

/* Errors no boundary sees (event handlers, promises nobody awaited) still reach the reporter */
export function installGlobalErrorHandlers() {
  if (typeof window === "undefined") return;
  window.addEventListener("error", e => reporter && reportError(e.error ?? e.message, { source: "window" }));
  window.addEventListener("unhandledrejection", e => reporter && reportError(e.reason, { source: "window" }));
}

/* The text and stack of whatever was thrown, for the development-only details panel */
export function describeError(error: unknown): string {
  if (error instanceof Error) return error.stack ?? `${error.name}: ${error.message}`;
  if (typeof error === "object" && error && "statusText" in error) {
    const r = error as { status?: number; statusText?: string; data?: unknown };
    return `${r.status ?? ""} ${r.statusText ?? ""}\n${typeof r.data === "string" ? r.data : JSON.stringify(r.data)}`;
  }
  return String(error);
}
