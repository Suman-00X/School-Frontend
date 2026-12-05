import { api, type Query } from "@/common/api";

/* The account summary embedded in every profile (student, parent, teacher, staff). A student's
   email and phone are left out for those who may not read them (users.students.readContact). */
export type UserSummary = {
  id: string;
  firstName: string;
  lastName: string;
  /* null: a student or parent without email (AUD-013) */
  email?: string | null;
  phone?: string | null;
  /* A school-issued sign-in name (families) */
  username?: string | null;
  role: string;
};

/* For short lists a screen needs whole (fee heads, vendors, salary components): up to `max` rows,
   100 a page; `total` says how many there are. Not for people: student, parent, staff and
   borrower pickers search on the server (useServerSearch, useStudentSearch). */
export async function fetchAllPages<T>(path: string, query: Query = {}, max = 500): Promise<{ rows: T[]; total: number }> {
  const rows: T[] = [];
  let total = 0;
  for (let page = 1; rows.length < max; page++) {
    const res = await api.get<T[]>(path, { ...query, page, limit: 100 });
    rows.push(...res.data);
    total = res.meta?.total ?? rows.length;
    if (!res.meta || page >= res.meta.totalPages) break;
  }
  return { rows, total };
}

/* Case-insensitive match of every word in `search` against the joined fields */
export const matchesSearch = (search: string, ...fields: (string | null | undefined)[]) => {
  const haystack = fields.filter(Boolean).join(" ").toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every(word => haystack.includes(word));
};
