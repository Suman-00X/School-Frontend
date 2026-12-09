import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isApiError, type ListMeta, segment } from "@/common/api";
import { platformApi } from "./client";
import type { ApiBody, ApiQuery } from "@/common/api/contract";
import type { SystemAdmin } from "./session";

export type CatalogueModule = { key: string; label: string; description: string; core: boolean };

export type ModuleState = { key: string; label: string; core: boolean; enabled: boolean };

export type SchoolStatus = "ACTIVE" | "SUSPENDED";

export type SchoolDeletion = {
  requestedAt: string;
  dueAt: string;
  requestedBy: string;
  exportId: string | null;
  exportOverridden: boolean;
};

export type SchoolSummary = {
  id: string;
  code: string;
  name: string;
  status: SchoolStatus;
  suspendedAt: string | null;
  /* Confirmed and waiting for its date (null: not being deleted) */
  deletion: SchoolDeletion | null;
  /* Switched-on modules, core ones included */
  modules: string[];
  /* Declared at onboarding (what the school is charged for); null for older schools */
  studentCount: number | null;
  createdAt: string;
};

export type SchoolAdmin = {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string;
  phone: string | null;
  status: string;
  invitationPending: boolean;
  lastLoginAt: string | null;
};

export type SchoolProfile = {
  address: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  description: string | null;
  timezone: string;
  currency: string;
  country: string;
};

export type SchoolDetail = SchoolSummary & {
  moduleStates: ModuleState[];
  /* null while the school is suspended (its databases are closed) */
  profile: SchoolProfile | null;
  admins: SchoolAdmin[];
  /* Students on the school's roll now (null while suspended) */
  enrolledStudents: number | null;
  suspensionReason: string | null;
  /* Codes it had before a re-code: still accepted at sign-in, never given to another school */
  formerCodes: string[];
};

export type SchoolSort = "newest" | "oldest" | "name" | "students";

export type SchoolFilters = ApiQuery<"/platform/schools">;

export type SchoolList = { rows: SchoolSummary[]; meta: ListMeta & { statusCounts: Record<SchoolStatus, number> } };

/* The link goes to the administrator's own email and phone: the console only learns where */
export type Invitation = {
  userId: string;
  expiresAt: string;
  sentTo: { email: boolean; sms: boolean };
  sent: boolean;
  /* Why the email did not go: the platform's email set-up, or this address */
  emailProblem?: "NOT_SET_UP" | "NOT_DELIVERED" | null;
};

export type ExportStatus = "QUEUED" | "RUNNING" | "READY" | "FAILED" | "EXPIRED";

export type SchoolExport = {
  id: string;
  schoolId: string;
  schoolCode: string;
  status: ExportStatus;
  requestedBy: string;
  sizeBytes: number | null;
  sha256: string | null;
  contents: {
    tables: number;
    rows: number;
    collections: number;
    documents: number;
    files: number;
    fileBytes: number;
  } | null;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
  expiresAt: string | null;
};

export type Tombstone = {
  id: string;
  code: string;
  name: string;
  schoolCreatedAt: string | null;
  deletionRequestedAt: string | null;
  deletionRequestedBy: string | null;
  deletedAt: string;
  exportId: string | null;
  exportOverridden: boolean;
};

export type AuditEntry = {
  id: string;
  occurredAt: string;
  action: string;
  outcome: "SUCCESS" | "FAILURE";
  actor: { type: "SYSTEM_ADMIN" | "CLI" | "SYSTEM" | "ANONYMOUS"; systemAdminId: string | null; label: string | null };
  school: { id: string | null; code: string | null } | null;
  ipAddress: string | null;
  userAgent: string | null;
  details: Record<string, unknown>;
};

/* from / to: dates (the API takes a date or a date-time) */
export type AuditFilters = Omit<ApiQuery<"/platform/audit-log">, "from" | "to"> & { from?: string; to?: string };

export type OnboardBody = ApiBody<"/platform/schools", "post">;
/* A module that can be switched on or off */
export type OptionalModuleKey = OnboardBody["modules"][number];
/* Step 1 (password): which second factor comes next, with a 5-minute challenge */
export type PasswordResult = {
  secondFactor: "TOTP" | "ENROL";
  challenge: string;
  expiresAt: string;
  /* First sign-in (or after a reset): the new authenticator app's secret */
  /* qrCode: the setup link as a QR code, an SVG data URL for an <img> */
  enrolment?: { secret: string; issuer: string; account: string; otpauthUri: string; qrCode?: string };
};

export type SignedIn = {
  systemAdmin: SystemAdmin;
  expiresAt: string;
  recoveryCodes?: string[];
  usedRecoveryCode?: boolean;
  recoveryCodesLeft?: number;
};

const keys = {
  all: ["platform"] as const,
  me: ["platform", "me"] as const,
  catalogue: ["platform", "modules"] as const,
  schools: (filters: object) => ["platform", "schools", filters] as const,
  school: (id: string) => ["platform", "school", id] as const,
  exports: (id: string) => ["platform", "school", id, "exports"] as const,
  audit: (filters: object) => ["platform", "audit", filters] as const,
  tombstones: ["platform", "deleted-schools"] as const
};

export const platformKeys = keys;

export const systemAdminLogin = (body: ApiBody<"/platform/auth/login", "post">) =>
  platformApi.post<PasswordResult>("/auth/login", body);

export const verifySecondFactor = (body: ApiBody<"/platform/auth/login/verify", "post">) =>
  platformApi.post<SignedIn>("/auth/login/verify", body);

export const confirmEnrolment = (body: ApiBody<"/platform/auth/totp/enrolment", "post">) =>
  platformApi.post<SignedIn>("/auth/totp/enrolment", body);

export const regenerateRecoveryCodes = (code: ApiBody<"/platform/auth/recovery-codes", "post">["code"]) =>
  platformApi.post<{ recoveryCodes: string[] }>("/auth/recovery-codes", { code });

export const systemAdminLogout = () => platformApi.post<null>("/auth/logout");

/* Who is signed in (from the session cookie): null when nobody is */
export const fetchSystemAdmin = async () => {
  try {
    return (await platformApi.get<SystemAdmin>("/auth/me")).data;
  } catch (e) {
    if (isApiError(e) && e.status === 401) return null;
    throw e;
  }
};

export const useModuleCatalogue = () =>
  useQuery({
    queryKey: keys.catalogue,
    queryFn: async () => (await platformApi.get<CatalogueModule[]>("/modules")).data,
    staleTime: Infinity
  });

export const useSchools = (filters: SchoolFilters) =>
  useQuery({
    queryKey: keys.schools(filters),
    queryFn: async (): Promise<SchoolList> => {
      const res = await platformApi.get<SchoolSummary[]>("/schools", filters);
      return { rows: res.data, meta: res.meta as SchoolList["meta"] };
    },
    placeholderData: keepPreviousData
  });

export const useSchool = (id: string) =>
  useQuery({
    queryKey: keys.school(id),
    queryFn: async () => (await platformApi.get<SchoolDetail>(`/schools/${segment(id)}`)).data
  });

export const checkCode = async (code: string) =>
  (await platformApi.get<{ code: string; available: boolean }>("/schools/code-availability", { code })).data;

export function useOnboardSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: OnboardBody) =>
      platformApi.post<{ school: SchoolDetail; invitation: Invitation }>("/schools", body),
    onSuccess: res => {
      qc.setQueryData(keys.school(res.data.school.id), res.data.school);
      void qc.invalidateQueries({ queryKey: ["platform", "schools"] });
    }
  });
}

/* The school's answer replaces the cached one, and the list picks up the change */
function useSchoolMutation<V>(id: string, fn: (vars: V) => Promise<{ data: SchoolDetail; message: string }>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: res => {
      qc.setQueryData(keys.school(id), res.data);
      void qc.invalidateQueries({ queryKey: ["platform", "schools"] });
    }
  });
}

export const useSetStudentCount = (id: string) =>
  useSchoolMutation(id, (studentCount: ApiBody<"/platform/schools/{schoolId}", "patch">["studentCount"]) =>
    platformApi.patch<SchoolDetail>(`/schools/${segment(id)}`, { studentCount })
  );

export const useSetModules = (id: string) =>
  useSchoolMutation(id, (modules: ApiBody<"/platform/schools/{schoolId}/modules", "put">["modules"]) =>
    platformApi.put<SchoolDetail>(`/schools/${segment(id)}/modules`, { modules })
  );

export const useSuspend = (id: string) =>
  useSchoolMutation(id, (reason: ApiBody<"/platform/schools/{schoolId}/suspension", "post">["reason"]) =>
    platformApi.post<SchoolDetail>(`/schools/${segment(id)}/suspension`, { reason })
  );

export const useResume = (id: string) =>
  useSchoolMutation(id, () => platformApi.delete<SchoolDetail>(`/schools/${segment(id)}/suspension`));

export type DeletionBody = ApiBody<"/platform/schools/{schoolId}/deletion", "post">;

export const useRequestDeletion = (id: string) =>
  useSchoolMutation(id, (body: DeletionBody) =>
    platformApi.post<SchoolDetail>(`/schools/${segment(id)}/deletion`, body)
  );

export const useCancelDeletion = (id: string) =>
  useSchoolMutation(id, () => platformApi.delete<SchoolDetail>(`/schools/${segment(id)}/deletion`));

export const useRecode = (id: string) =>
  useSchoolMutation(id, (body: ApiBody<"/platform/schools/{schoolId}/code", "put">) =>
    platformApi.put<SchoolDetail>(`/schools/${segment(id)}/code`, body)
  );

/* Exports of one school; polled while one is being made */
export const useExports = (id: string) =>
  useQuery({
    queryKey: keys.exports(id),
    queryFn: async () => (await platformApi.get<SchoolExport[]>(`/schools/${segment(id)}/exports`)).data,
    refetchInterval: query =>
      query.state.data?.some(e => e.status === "QUEUED" || e.status === "RUNNING") ? 3000 : false
  });

export function useRequestExport(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => platformApi.post<SchoolExport>(`/schools/${segment(id)}/exports`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.exports(id) })
  });
}

/* A link that works for a few minutes (each one is in the audit trail) */
export const exportDownloadLink = async (schoolId: string, exportId: string) =>
  (
    await platformApi.post<{ url: string; fileName: string; expiresAt: string }>(
      `/schools/${segment(schoolId)}/exports/${segment(exportId)}/download-link`
    )
  ).data;

export const useTombstones = () =>
  useQuery({
    queryKey: keys.tombstones,
    queryFn: async () => (await platformApi.get<Tombstone[]>("/deleted-schools")).data
  });

export const useAuditLog = (filters: AuditFilters) =>
  useQuery({
    queryKey: keys.audit(filters),
    queryFn: async () => {
      const res = await platformApi.get<AuditEntry[]>("/audit-log", filters);
      return { rows: res.data, meta: res.meta as ListMeta };
    },
    placeholderData: keepPreviousData
  });

export function useInviteAdmin(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      platformApi.post<Invitation>(`/schools/${segment(id)}/admins/${segment(userId)}/invitations`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.school(id) })
  });
}
