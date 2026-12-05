import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isApiError, type ListMeta } from "@/common/api";
import { platformApi } from "./client";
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

export type SchoolFilters = { search?: string; status?: SchoolStatus; module?: string; sort?: SchoolSort; page?: number; limit?: number };

export type SchoolList = { rows: SchoolSummary[]; meta: ListMeta & { statusCounts: Record<SchoolStatus, number> } };

/* The link goes to the administrator's own email and phone: the console only learns where */
export type Invitation = { userId: string; expiresAt: string; sentTo: { email: boolean; sms: boolean }; sent: boolean };

export type ExportStatus = "QUEUED" | "RUNNING" | "READY" | "FAILED" | "EXPIRED";

export type SchoolExport = {
  id: string;
  schoolId: string;
  schoolCode: string;
  status: ExportStatus;
  requestedBy: string;
  sizeBytes: number | null;
  sha256: string | null;
  contents: { tables: number; rows: number; collections: number; documents: number; files: number; fileBytes: number } | null;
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

export type AuditFilters = { schoolId?: string; action?: string; outcome?: string; from?: string; to?: string; page?: number; limit?: number };

export type OnboardBody = {
  school: {
    name: string;
    code: string;
    studentCount: number;
    address: string;
    contactEmail: string;
    contactPhone: string;
    description?: string;
    timezone: string;
    currency: string;
    country: string;
  };
  admin: { firstName: string; middleName?: string; lastName: string; email: string; phone?: string };
  modules: string[];
};

/* Step 1 (password): which second factor comes next, with a 5-minute challenge */
export type PasswordResult = {
  secondFactor: "TOTP" | "ENROL";
  challenge: string;
  expiresAt: string;
  /* First sign-in (or after a reset): the new authenticator app's secret */
  enrolment?: { secret: string; issuer: string; account: string; otpauthUri: string };
};

export type SignedIn = { systemAdmin: SystemAdmin; expiresAt: string; recoveryCodes?: string[]; usedRecoveryCode?: boolean; recoveryCodesLeft?: number };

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

export const systemAdminLogin = (body: { email: string; password: string }) => platformApi.post<PasswordResult>("/auth/login", body);

export const verifySecondFactor = (body: { challenge: string; code?: string; recoveryCode?: string }) =>
  platformApi.post<SignedIn>("/auth/login/verify", body);

export const confirmEnrolment = (body: { challenge: string; code: string }) => platformApi.post<SignedIn>("/auth/totp/enrolment", body);

export const regenerateRecoveryCodes = (code: string) => platformApi.post<{ recoveryCodes: string[] }>("/auth/recovery-codes", { code });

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
  useQuery({ queryKey: keys.catalogue, queryFn: async () => (await platformApi.get<CatalogueModule[]>("/modules")).data, staleTime: Infinity });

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
  useQuery({ queryKey: keys.school(id), queryFn: async () => (await platformApi.get<SchoolDetail>(`/schools/${id}`)).data });

export const checkCode = async (code: string) =>
  (await platformApi.get<{ code: string; available: boolean }>("/schools/code-availability", { code })).data;

export function useOnboardSchool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: OnboardBody) => platformApi.post<{ school: SchoolDetail; invitation: Invitation }>("/schools", body),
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
  useSchoolMutation(id, (studentCount: number) => platformApi.patch<SchoolDetail>(`/schools/${id}`, { studentCount }));

export const useSetModules = (id: string) =>
  useSchoolMutation(id, (modules: string[]) => platformApi.put<SchoolDetail>(`/schools/${id}/modules`, { modules }));

export const useSuspend = (id: string) =>
  useSchoolMutation(id, (reason: string) => platformApi.post<SchoolDetail>(`/schools/${id}/suspension`, { reason }));

export const useResume = (id: string) => useSchoolMutation(id, () => platformApi.delete<SchoolDetail>(`/schools/${id}/suspension`));

export type DeletionBody = { confirmCode: string; reason?: string; overrideExport?: boolean; overrideReason?: string };

export const useRequestDeletion = (id: string) =>
  useSchoolMutation(id, (body: DeletionBody) => platformApi.post<SchoolDetail>(`/schools/${id}/deletion`, body));

export const useCancelDeletion = (id: string) => useSchoolMutation(id, () => platformApi.delete<SchoolDetail>(`/schools/${id}/deletion`));

export const useRecode = (id: string) =>
  useSchoolMutation(id, (body: { code: string; confirmCode: string }) => platformApi.put<SchoolDetail>(`/schools/${id}/code`, body));

/* Exports of one school; polled while one is being made */
export const useExports = (id: string) =>
  useQuery({
    queryKey: keys.exports(id),
    queryFn: async () => (await platformApi.get<SchoolExport[]>(`/schools/${id}/exports`)).data,
    refetchInterval: query => (query.state.data?.some(e => e.status === "QUEUED" || e.status === "RUNNING") ? 3000 : false)
  });

export function useRequestExport(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => platformApi.post<SchoolExport>(`/schools/${id}/exports`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.exports(id) })
  });
}

/* A link that works for a few minutes (each one is in the audit trail) */
export const exportDownloadLink = async (schoolId: string, exportId: string) =>
  (await platformApi.post<{ url: string; fileName: string; expiresAt: string }>(`/schools/${schoolId}/exports/${exportId}/download-link`)).data;

export const useTombstones = () =>
  useQuery({ queryKey: keys.tombstones, queryFn: async () => (await platformApi.get<Tombstone[]>("/deleted-schools")).data });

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
    mutationFn: (userId: string) => platformApi.post<Invitation>(`/schools/${id}/admins/${userId}/invitations`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.school(id) })
  });
}
