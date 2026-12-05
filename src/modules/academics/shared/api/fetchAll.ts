import { fetchAll as fetchAllRows, type Query } from "@/common/api";

/* Every row of a paginated list (common/api fetchAll), capped at 1,000 rows for academics'
   pickers over short school-wide lists */
export const fetchAll = <T>(
  path: string,
  query: Query = {},
  opts: { max?: number; academicYearId?: string | null } = {}
) => fetchAllRows<T>(path, query, { maxRows: opts.max ?? 1000, academicYearId: opts.academicYearId });
