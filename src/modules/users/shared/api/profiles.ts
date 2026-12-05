import type { Schemas } from "@/common/api/contract";

/* The account summary embedded in every profile (student, parent, teacher, staff). A student's
   email, phone and username are left out for those who may not read them (users.students.readContact). */
export type UserSummary = Schemas["UserSummary"];

/* Case-insensitive match of every word in `search` against the joined fields */
export const matchesSearch = (search: string, ...fields: (string | null | undefined)[]) => {
  const haystack = fields.filter(Boolean).join(" ").toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every(word => haystack.includes(word));
};
