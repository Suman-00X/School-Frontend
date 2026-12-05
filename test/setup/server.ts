/* The API, answered in the test process (MSW): each test adds the endpoints it needs with
   server.use(...). A request nothing answers fails the test, so a screen's calls are explicit. */
import { http, HttpResponse, type JsonBodyType } from "msw";
import { setupServer } from "msw/node";

export const API = "http://school.test/api/v1";
export const url = (path: string) => `${API}${path}`;

export const server = setupServer();

/* The API's envelope: { success, message, data, meta? } */
export const ok = (data: unknown, extra: { message?: string; meta?: unknown; status?: number } = {}) =>
  HttpResponse.json(
    {
      success: true,
      message: extra.message ?? "OK",
      data,
      ...(extra.meta !== undefined && { meta: extra.meta })
    } as JsonBodyType,
    {
      status: extra.status ?? 200
    }
  );

export const list = (rows: unknown[], message = "OK") =>
  ok(rows, { message, meta: { page: 1, limit: 100, total: rows.length, totalPages: 1 } });

export const fail = (
  status: number,
  message: string,
  extra: { code?: string; details?: unknown[]; headers?: Record<string, string> } = {}
) =>
  HttpResponse.json(
    { success: false, message, error: { code: extra.code ?? "ERROR", details: extra.details ?? [] } } as JsonBodyType,
    { status, headers: extra.headers }
  );

export { http, HttpResponse };
