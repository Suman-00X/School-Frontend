import { api, type Query } from "./client";

/* Every row of a paginated list, 100 a page, for short lists a screen needs whole (pickers,
   setup tables). Stops after `maxRows` rows or `maxPages` pages when given. Not for people:
   student, parent, staff and borrower pickers search on the server (useServerSearch).
   `academicYearId` overrides the header's year (null: no year) as in api.get. */
export async function fetchAll<T>(
  path: string,
  query: Query = {},
  opts: { maxRows?: number; maxPages?: number; academicYearId?: string | null } = {}
): Promise<T[]> {
  const { maxRows = Infinity, maxPages = Infinity } = opts;
  const request = opts.academicYearId !== undefined ? { academicYearId: opts.academicYearId } : undefined;
  const rows: T[] = [];
  for (let page = 1; rows.length < maxRows && page <= maxPages; page++) {
    const res = await api.get<T[]>(path, { ...query, page, limit: 100 }, request);
    rows.push(...res.data);
    if (!res.meta || page >= res.meta.totalPages) break;
  }
  return rows;
}
