import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiList, useApiMutation } from "@/common/hooks";
import type { ApiBody, ApiQuery } from "@/common/api/contract";

const BASE = "/administration/access";

/* ---- permission catalogue: GET /administration/access/permissions ---- */

export type CataloguePermission = {
  key: string;
  resource: string;
  action: string;
  label: string;
  roles: string[];
  ownerOnly: boolean;
  selfService: boolean;
  grantable: boolean;
};
export type CatalogueResource = { resource: string; label: string; permissions: CataloguePermission[] };
export type CatalogueModule = {
  module: string;
  label: string;
  /* Has owners and operator roles (the add-on modules) */
  operatorRoles: boolean;
  ownerRole: string | null;
  resources: CatalogueResource[];
};

/* What an operator role may hold, per module (or every add-on module without one) */
export const useGrantableCatalogue = (module?: string, enabled = true) =>
  useQuery({
    queryKey: [`${BASE}/permissions`, { module: module ?? "", grantable: true }],
    enabled,
    staleTime: 10 * 60_000,
    queryFn: async ({ signal }) =>
      (await api.get<CatalogueModule[]>(`${BASE}/permissions`, { module, grantable: true }, { signal })).data
  });

/* The add-on modules the signed-in person administers: ADMIN all of them, an owner theirs */
export function useManagedModules() {
  const { can } = useAuth();
  const catalogue = useGrantableCatalogue(undefined, can("administration.access.read"));
  const modules = useMemo(
    () =>
      (catalogue.data ?? [])
        .filter(m => m.operatorRoles && can(`${m.module}.access.manage`))
        .map(m => ({ value: m.module, label: m.label })),
    [catalogue.data, can]
  );
  return { modules, isLoading: catalogue.isLoading, error: catalogue.error };
}

/* ---- operator roles ---- */

export type PermissionDetail = { key: string; label: string; available: boolean };

export type OperatorRole = {
  id: string;
  module: string;
  moduleLabel: string;
  name: string;
  description: string | null;
  permissions: string[];
  permissionDetails: PermissionDetail[];
  /* Live or upcoming assignments */
  holders?: number;
  createdAt: string;
  updatedAt: string;
};

export type OperatorRoleBody = ApiBody<"/administration/access/operator-roles", "post">;
/* An add-on module that has operator roles and owners */
export type AccessModule = OperatorRoleBody["module"];
export type OperatorRoleChanges = ApiBody<"/administration/access/operator-roles/{operatorRoleId}", "patch">;
export type OperatorRoleQuery = ApiQuery<"/administration/access/operator-roles">;

export const useOperatorRoles = (query: OperatorRoleQuery, enabled = true) =>
  useApiList<OperatorRole>(`${BASE}/operator-roles`, query, { enabled });

export const useOperatorRole = (id: string | null | undefined) =>
  useApiGet<OperatorRole>(id ? `${BASE}/operator-roles/${segment(id)}` : null);

const invalidate = [BASE];

export const useCreateOperatorRole = () =>
  useApiMutation((body: OperatorRoleBody) => api.post<OperatorRole>(`${BASE}/operator-roles`, body), { invalidate });

export const useUpdateOperatorRole = (id: string) =>
  useApiMutation(
    (changes: OperatorRoleChanges) => api.patch<OperatorRole>(`${BASE}/operator-roles/${segment(id)}`, changes),
    {
      invalidate
    }
  );

export const useDeleteOperatorRole = () =>
  useApiMutation((id: string) => api.delete<OperatorRole>(`${BASE}/operator-roles/${segment(id)}`), { invalidate });

/* ---- assignments ---- */

export type AssignmentKind = "OPERATOR" | "OWNER";
export type AssignmentStatus = "SCHEDULED" | "ACTIVE" | "EXPIRED" | "REVOKED";
export const ASSIGNMENT_STATUSES: AssignmentStatus[] = ["ACTIVE", "SCHEDULED", "EXPIRED", "REVOKED"];

type PersonRef = { id: string; firstName: string; lastName: string; role: string };

export type Assignment = {
  id: string;
  kind: AssignmentKind;
  module: string;
  moduleLabel: string;
  operatorRoleId: string | null;
  userId: string;
  validFrom: string | null;
  validTo: string | null;
  note: string | null;
  status: AssignmentStatus;
  user: PersonRef & { email: string; status: string };
  operatorRole: { id: string; name: string; module: string } | null;
  assignedBy: string;
  assigner: PersonRef | null;
  revokedAt: string | null;
  revoker: PersonRef | null;
  revokeReason: "REVOKED" | "HANDOVER" | null;
  createdAt: string;
};

export type AssignmentQuery = ApiQuery<"/administration/access/assignments">;
/* An operator role (the role says the module) or a module's ownership: the API checks which */
export type NewAssignment = Omit<
  ApiBody<"/administration/access/assignments", "post">,
  "kind" | "operatorRoleId" | "module"
> &
  ({ kind?: "OPERATOR"; operatorRoleId: string } | { kind: "OWNER"; module: AccessModule });

export type AssignmentChanges = ApiBody<"/administration/access/assignments/{assignmentId}", "patch">;

export const useAssignments = (query: AssignmentQuery, enabled = true) =>
  useApiList<Assignment>(`${BASE}/assignments`, query, { enabled });

export const useAssignment = (id: string | null | undefined) =>
  useApiGet<Assignment>(id ? `${BASE}/assignments/${segment(id)}` : null);

export const useCreateAssignment = () =>
  useApiMutation((body: NewAssignment) => api.post<Assignment>(`${BASE}/assignments`, body), { invalidate });

export const useUpdateAssignment = () =>
  useApiMutation(
    ({ id, changes }: { id: string; changes: AssignmentChanges }) =>
      api.patch<Assignment>(`${BASE}/assignments/${segment(id)}`, changes),
    { invalidate }
  );

export const useRevokeAssignment = () =>
  useApiMutation((id: string) => api.delete<Assignment>(`${BASE}/assignments/${segment(id)}`), { invalidate });

/* "Library assistant" or "Owner" */
export const accessName = (a: Pick<Assignment, "kind" | "operatorRole">) =>
  a.kind === "OWNER" ? "Owner" : (a.operatorRole?.name ?? "Operator role");

/* ---- handovers ---- */

export type HandoverBody = ApiBody<"/administration/access/handovers", "post">;

export type HandoverResult = {
  module: string;
  moduleLabel: string;
  from: { id: string; name: string; role: string };
  to: { id: string; name: string; role: string };
  note: string;
  assignments: {
    kind: AssignmentKind;
    label: string;
    operatorRole: { id: string; name: string } | null;
    endedAssignmentId: string;
    assignmentId: string;
    validFrom: string | null;
    validTo: string | null;
  }[];
  records: { kind: string; label: string; count: number; records: { id: string; name: string }[] }[];
};

export const useHandover = () =>
  useApiMutation((body: HandoverBody) => api.post<HandoverResult>(`${BASE}/handovers`, body), { invalidate });

/* ---- role policies: the school's changes to the built-in employee roles (ADMIN) ---- */

export type PolicyPermission = {
  key: string;
  action: string;
  label: string;
  /* Held by the role in the built-in catalogue */
  byDefault: boolean;
  /* Held now (the default, less what was taken, plus what was added) */
  held: boolean;
  removable: boolean;
  addable: boolean;
};
export type RolePolicySummary = { role: string; removed: string[]; added: string[]; updatedAt: string | null };
export type RolePolicy = RolePolicySummary & {
  modules: {
    module: string;
    label: string;
    resources: { resource: string; label: string; permissions: PolicyPermission[] }[];
  }[];
};

export const useRolePolicies = () => useApiGet<RolePolicySummary[]>(`${BASE}/role-policies`);
export const useRolePolicy = (role: string) => useApiGet<RolePolicy>(role ? `${BASE}/role-policies/${role}` : null);
type RolePolicyBody = Required<ApiBody<"/administration/access/role-policies/{role}", "put">>;
export const saveRolePolicy = ({ role, removed, added }: RolePolicyBody & { role: string }) =>
  api.put<RolePolicy>(`${BASE}/role-policies/${role}`, { removed, added });
