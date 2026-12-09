import { ApiError } from "./errors";

/* Values from the address bar (route params), links and records go into API paths, so they
   must never change which endpoint is called (AUD-127): "../../auth/sessions" as a ticket id
   would otherwise make the browser call GET /auth/sessions. Two guards:
   - apiPath`/helpdesk/tickets/${id}` encodes every value as one path segment;
   - assertSafePath (run on every request by the API client) refuses a path with a dot
     segment (also percent-encoded), a backslash, a query or a fragment. */

const INVALID_LINK = "This link is not valid. Go back and open it again.";

const invalid = () => new ApiError({ status: 400, code: "INVALID_PATH", message: INVALID_LINK });

/* One path segment: encoded, never empty, "." or ".." */
export function segment(value: string | number) {
  const text = String(value);
  if (text === "" || text === "." || text === "..") throw invalid();
  return encodeURIComponent(text);
}

/* apiPath`/academics/homework/${homeworkId}/submissions` */
export function apiPath(strings: TemplateStringsArray, ...values: (string | number)[]) {
  return strings.reduce((path, part, i) => path + part + (i < values.length ? segment(values[i]!) : ""), "");
}

/* A dot segment, raw or percent-encoded (".", "..", "%2e", ".%2E"), a backslash (read as "/"),
   or the start of a query or fragment (queries go in the `query` option) */
const UNSAFE = /(^|\/)(\.|%2e){1,2}(\/|$)|\\|%5c|[?#]/i;

export function assertSafePath(path: string) {
  if (UNSAFE.test(path)) throw invalid();
  return path;
}
