import type { components, paths } from "./generated/schema";

/* Friendly access to the types generated from the backend's OpenAPI document (AUD-174;
   `npm run api:types`, scripts/api-types.js). Paths are written as the client calls them,
   without /api/v1, with the route's parameter names:

     export type Student = Schemas["Student"];
     export type StudentAdmission = ApiBody<"/users/students", "post">;
     export type StudentFilters = ApiQuery<"/users/students">;
     export type StudentDetail = ApiData<"/users/students/{studentId}">;

   A route without a response schema yet has `unknown` data: keep a hand-written type for it
   until the backend declares one (docs/openapi.json lists which have one). */

export type Schemas = components["schemas"];

type Full<P extends string> = `/api/v1${P}`;
type Strip<K> = K extends `/api/v1${infer P}` ? P : never;

/* Every path of the API, without /api/v1 */
export type ApiPath = Strip<keyof paths>;
export type ApiMethod<P extends ApiPath> = Exclude<keyof paths[Full<P>], "parameters"> & string;

type Operation<P extends ApiPath, M extends ApiMethod<P>> = paths[Full<P>][M];
type Success<R> = R extends { 200: infer A }
  ? A
  : R extends { 201: infer A }
    ? A
    : R extends { 202: infer A }
      ? A
      : never;
type Json<C> = C extends { content: { "application/json": infer T } } ? T : never;

/* The whole success answer: { success, message, data, meta? } */
export type ApiEnvelope<P extends ApiPath, M extends ApiMethod<P> = "get" & ApiMethod<P>> =
  Operation<P, M> extends { responses: infer R } ? Json<Success<R>> : never;

/* The `data` of the success answer */
export type ApiData<P extends ApiPath, M extends ApiMethod<P> = "get" & ApiMethod<P>> =
  ApiEnvelope<P, M> extends { data: infer D } ? D : never;

/* The JSON request body */
export type ApiBody<P extends ApiPath, M extends ApiMethod<P>> =
  Operation<P, M> extends { requestBody?: infer B } ? Json<NonNullable<B>> : never;

/* The query string's fields */
export type ApiQuery<P extends ApiPath, M extends ApiMethod<P> = "get" & ApiMethod<P>> =
  Operation<P, M> extends { parameters: { query?: infer Q } } ? NonNullable<Q> : never;
