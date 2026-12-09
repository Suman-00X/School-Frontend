import { useQuery } from "@tanstack/react-query";
import { api, EMPLOYEE_ROLES, type Account, type Query, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import type { ApiBody, Schemas } from "@/common/api/contract";

export const useAccount = (userId: string | undefined) =>
  useApiGet<Account>(userId ? `/users/${segment(userId)}` : null);

/* Any subset of the person fields, and username. null clears phone and username, and the email of
   a student or parent (AUD-013; 422 for staff). 409: email or username taken, or another parent
   has the mobile number (detail reason PARENT_PHONE_TAKEN).
   version: the account's updatedAt as read (409 VERSION_CONFLICT when someone changed it since) */
export type AccountPatch = ApiBody<"/users/{userId}", "patch">;
export const updateAccount = (userId: string, body: AccountPatch, version?: string) =>
  api.patch<Account>(`/users/${segment(userId)}`, body, { version });

/* Signs the person out of every device at once */
export const deactivateAccount = (userId: string) => api.delete<null>(`/users/${segment(userId)}`);

/* A deactivated account active again: same email, password, profile and history */
export const restoreAccount = (userId: string) => api.post<Account>(`/users/${segment(userId)}/restore`, {});

/* An employee's new role; signs them out everywhere. The answer says what happened to the profile. */
export type RoleChange = Schemas["AccountRoleChange"];
export type NewRole = ApiBody<"/users/{userId}/role", "put">["role"];
export const changeRole = ({ userId, role }: { userId: string; role: NewRole }) =>
  api.put<RoleChange>(`/users/${segment(userId)}/role`, { role });

/* ---- the role profile behind an account ---- */

type ProfileRow = Pick<Schemas["Teacher"], "id" | "userId" | "employeeCode">;

const MAX_PAGES = 10;

async function findByUser(path: string, query: Query, userId: string) {
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await api.get<ProfileRow[]>(path, { ...query, page, limit: 100 });
    const hit = res.data.find(r => r.userId === userId);
    if (hit) return hit;
    if (!res.meta || page >= res.meta.totalPages) break;
  }
  return null;
}

const STAFF_ROLES = EMPLOYEE_ROLES.filter(r => r !== "TEACHER");

/* Gap: an account does not name its profile. Teachers and staff (filtered by role) are few enough
   to page through and match on userId; students and parents are not looked up. */
export function useRoleProfile(account: Account | undefined) {
  const { can } = useAuth();
  const kind = !account
    ? null
    : account.role === "TEACHER"
      ? "teacher"
      : STAFF_ROLES.includes(account.role)
        ? "staff"
        : account.role === "STUDENT"
          ? "student"
          : "parent";
  const path = kind === "teacher" ? "/users/teachers" : "/users/staff";
  const searchable =
    (kind === "teacher" && can("users.teachers.read")) || (kind === "staff" && can("users.staff.read"));
  const q = useQuery({
    queryKey: [path, "byUser", account?.id],
    enabled: !!account && searchable,
    staleTime: 5 * 60_000,
    queryFn: () => findByUser(path, kind === "staff" ? { role: account!.role } : {}, account!.id)
  });
  const to = q.data ? `${path}/${q.data.id}` : null;
  return { kind, searchable, to, code: q.data?.employeeCode, isLoading: q.isLoading && searchable };
}
