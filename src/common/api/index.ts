export { api, request, buildUrl, saveBlob, endSession, onClientEvent, setAcademicYearHeader } from "./client";
export type { ApiResponse, ListMeta, Query, RequestOptions } from "./client";
export { fetchAll } from "./fetchAll";
export {
  ApiError,
  errorMessage,
  isApiError,
  isNetworkError,
  isOffline,
  isTimeoutError,
  isVersionConflict,
  RequestTimeoutError,
  toApiError
} from "./errors";
export { LONG_REQUEST_TIMEOUT_MS, REQUEST_TIMEOUT_MS } from "./timeout";
export type { ErrorDetail } from "./errors";
export { sessionStore } from "./session";
export type { Session, SessionUser, SchoolRef } from "./session";
export * from "./types";
