import { api, type Query, segment } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";

/* Privacy (AUD-016, AUD-034, AUD-122): the school's settings and retention schedule, the privacy
   notice, parents' consents, erasure, and everyone's own privacy page in the portal */

/* ---- settings and retention ---- */

export type RetentionClass = {
  key: string;
  label: string;
  description: string;
  days: number;
  defaultDays: number;
  min: number | null;
  max: number | null;
  configurable: boolean;
  changed: boolean;
};

export type GrievanceContact = {
  name: string | null;
  designation: string | null;
  email: string | null;
  phone: string | null;
  responseDays: number;
};

export type PrivacySettings = {
  retention: RetentionClass[];
  governmentExportRequiresConsent: boolean;
  requireAdmissionConsent: boolean;
  /* AUD-013: a student signs in only once a parent gave the consent STUDENT_LOGIN */
  studentLoginNeedsConsent?: boolean;
  grievanceOfficer?: GrievanceContact;
  updatedAt: string | null;
};

/* retention: days per data class, null back to the default */
export type PrivacySettingsChanges = ApiBody<"/privacy/settings", "patch">;
export const SETTINGS_PATH = "/privacy/settings";
export const usePrivacySettings = (enabled = true) => useApiGet<PrivacySettings>(SETTINGS_PATH, undefined, { enabled });
export const updatePrivacySettings = (changes: PrivacySettingsChanges) =>
  api.patch<PrivacySettings>(SETTINGS_PATH, changes);

export type PurgeRun = {
  id: string;
  dataClass: string;
  days: number;
  cutoff: string;
  removed: number;
  durationMs: number;
  error: string | null;
  trigger: "SCHEDULE" | "MANUAL";
  createdAt: string;
};
export const PURGE_RUNS_PATH = "/privacy/retention/runs";
export type RetentionDataClass = NonNullable<ApiBody<"/privacy/retention/runs", "post">["dataClasses"]>[number];
export const runPurge = (dataClasses?: RetentionDataClass[]) =>
  api.post<PurgeRun[]>(PURGE_RUNS_PATH, dataClasses ? { dataClasses } : {});

/* ---- notices ---- */

export type PrivacyNotice = {
  id: string | null;
  status: "DRAFT" | "PUBLISHED" | "TEMPLATE";
  version: number | null;
  title: string;
  body: string;
  fromTemplate: boolean;
  reviewRequired: boolean;
  publishedAt: string | null;
  inForce?: boolean;
  acknowledgements?: number;
  createdAt?: string;
  updatedAt?: string;
};
export const NOTICES_PATH = "/privacy/notices";
export const useNotices = () => useApiGet<{ current: string | null; notices: PrivacyNotice[] }>(NOTICES_PATH);
export const useNoticeTemplate = (enabled: boolean) =>
  useApiGet<PrivacyNotice>(`${NOTICES_PATH}/template`, undefined, { enabled });
export const createNoticeDraft = (body: ApiBody<"/privacy/notices", "post">) =>
  api.post<PrivacyNotice>(NOTICES_PATH, body);
export const updateNoticeDraft = ({
  id,
  ...changes
}: ApiBody<"/privacy/notices/{noticeId}", "patch"> & { id: string }) =>
  api.patch<PrivacyNotice>(`${NOTICES_PATH}/${segment(id)}`, changes);
export const deleteNoticeDraft = (id: string) => api.delete<PrivacyNotice>(`${NOTICES_PATH}/${segment(id)}`);
export const publishNotice = (id: string) => api.post<PrivacyNotice>(`${NOTICES_PATH}/${segment(id)}/publication`);

/* ---- consents ---- */

export const CONSENT_PURPOSES = [
  "CORE_EDUCATION",
  "PHOTO_INTERNAL",
  "PHOTO_PUBLICITY",
  "MESSAGES_SMS",
  "MESSAGES_WHATSAPP",
  "MESSAGES_EMAIL",
  "GOV_UDISE",
  "GOV_APAAR",
  /* AUD-013: refused or withdrawn turns the child's own sign-in off (required with studentLoginNeedsConsent) */
  "STUDENT_LOGIN"
] as const;
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];
export type ConsentStatus = "GIVEN" | "REFUSED" | "WITHDRAWN" | "NOT_RECORDED";

/* The backend's CONSENT_PURPOSE_LABELS, short enough for a table header */
export const PURPOSE_LABELS: Record<ConsentPurpose, { label: string; short: string }> = {
  CORE_EDUCATION: { label: "Processing the child's data for admission and schooling", short: "Core" },
  PHOTO_INTERNAL: { label: "Photographs for school records and ID cards", short: "Photos (school)" },
  PHOTO_PUBLICITY: {
    label: "Photographs in school publicity (website, social media, prospectus)",
    short: "Photos (publicity)"
  },
  MESSAGES_SMS: { label: "Messages by SMS", short: "SMS" },
  MESSAGES_WHATSAPP: { label: "Messages by WhatsApp", short: "WhatsApp" },
  MESSAGES_EMAIL: { label: "Messages by email", short: "Email" },
  GOV_UDISE: { label: "Sharing with UDISE+ (government school data)", short: "UDISE+" },
  GOV_APAAR: { label: "APAAR id (One Nation One Student ID)", short: "APAAR" },
  STUDENT_LOGIN: { label: "The child's own sign-in to the student portal", short: "Own sign-in" }
};

export const CONSENT_STATUS: Record<
  ConsentStatus,
  { label: string; tone: "success" | "danger" | "warning" | "neutral" }
> = {
  GIVEN: { label: "Given", tone: "success" },
  REFUSED: { label: "Refused", tone: "danger" },
  WITHDRAWN: { label: "Withdrawn", tone: "warning" },
  NOT_RECORDED: { label: "Not recorded", tone: "neutral" }
};

export type ConsentState = {
  purpose: ConsentPurpose;
  label: string;
  status: ConsentStatus;
  at: string | null;
  channel: string | null;
  givenByParentId: string | null;
  noticeVersion: number | null;
  changeable?: boolean;
};

export type ConsentRecord = {
  id: string;
  purpose: ConsentPurpose;
  status: Exclude<ConsentStatus, "NOT_RECORDED">;
  givenByParentId: string | null;
  noticeVersion: number | null;
  channel: string;
  recordedBy: string;
  createdAt: string;
};

export const CONSENTS_PATH = "/privacy/consents";
export const useStudentConsents = (studentId: string, enabled = true) =>
  useApiGet<{ studentId: string; purposes: ConsentState[]; history: ConsentRecord[] }>(
    CONSENTS_PATH,
    { studentId },
    { enabled }
  );
export type ConsentsInput = ApiBody<"/privacy/consents", "post">;
export const recordConsents = (body: ConsentsInput) => api.post(CONSENTS_PATH, body);

export type ConsentOverviewRow = {
  id: string;
  studentCode: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  consents: Record<ConsentPurpose, ConsentStatus>;
};

/* On the admission form: a parent by position in the form's parents */
export type AdmissionConsent = NonNullable<ApiBody<"/users/students", "post">["consents"]>[number];

/* ---- erasure ---- */

export type ErasureSubjectType = "STUDENT" | "PARENT" | "TEACHER" | "STAFF";
export const ERASURE_REASONS = [
  { value: "DATA_PRINCIPAL_REQUEST", label: "The person (or their parent) asked" },
  { value: "CONSENT_WITHDRAWN", label: "Consent was withdrawn" },
  { value: "PURPOSE_SERVED", label: "The purpose is served (left long ago)" },
  { value: "SCHOOL_POLICY", label: "The school's retention policy" },
  { value: "OTHER", label: "Other" }
] as const;

export type ErasurePreview = {
  subjectType: ErasureSubjectType;
  subjectId: string;
  code: string;
  alreadyErased: boolean;
  canErase: boolean;
  blockers: string[];
  parentsErasedWith: { id: string; relation: string; name: string }[];
  erases: string[];
  keeps: string[];
};

export type Erasure = {
  id: string;
  subjectType: ErasureSubjectType;
  subjectId: string;
  subjectCode: string;
  reason: string;
  reference: string | null;
  status: "COMPLETED" | "PARTIAL";
  counts: Record<string, number>;
  failedSteps: string[];
  viaErasureId: string | null;
  statutoryRecordId: string | null;
  createdAt: string;
  completedAt: string | null;
};

export const ERASURES_PATH = "/privacy/erasures";
export const useErasurePreview = (subjectType: ErasureSubjectType, subjectId: string, enabled: boolean) =>
  useApiGet<ErasurePreview>(`${ERASURES_PATH}/preview`, { subjectType, subjectId }, { enabled });
export type ErasureInput = ApiBody<"/privacy/erasures", "post">;
export const eraseSubject = (body: ErasureInput) => api.post<Erasure>(ERASURES_PATH, body);

export type StatutoryRecord = {
  id: string;
  kind: "ADMISSION_REGISTER" | "EMPLOYMENT_RECORD";
  subjectType: ErasureSubjectType;
  subjectCode: string;
  retainUntil: string;
  createdAt: string;
  payload?: unknown;
};
export const STATUTORY_PATH = "/privacy/statutory-records";
export const useStatutoryRecord = (id: string | null) =>
  useApiGet<StatutoryRecord>(id ? `${STATUTORY_PATH}/${segment(id)}` : null);

/* ---- the portal: my privacy, a child's consents and data ---- */

export type MyPrivacy = {
  notice: PrivacyNotice;
  published: boolean;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  contact?: GrievanceContact | null;
};
export const MY_PRIVACY_PATH = "/me/privacy";
export const useMyPrivacy = (enabled = true) => useApiGet<MyPrivacy>(MY_PRIVACY_PATH, undefined, { enabled });
export const acknowledgeNotice = (noticeId: ApiBody<"/me/privacy/acknowledgements", "post">["noticeId"]) =>
  api.post<MyPrivacy>(`${MY_PRIVACY_PATH}/acknowledgements`, { noticeId });

export const childConsentsPath = (studentId: string) => `/me/students/${segment(studentId)}/consents`;
export const useChildConsents = (studentId: string) => useApiGet<ConsentState[]>(childConsentsPath(studentId));
export const changeChildConsent = ({
  studentId,
  purpose,
  given
}: ApiBody<"/me/students/{studentId}/consents/{purpose}", "put"> & { studentId: string; purpose: ConsentPurpose }) =>
  api.put<ConsentState[]>(`${childConsentsPath(studentId)}/${purpose}`, { given });

/* The data the school holds: JSON to read here, or a file (JSON or a readable HTML page) */
export const myDataPath = "/me/privacy/data";
export const childDataPath = (studentId: string) => `/me/students/${segment(studentId)}/data`;
export const useHeldData = (path: string) => useApiGet<Record<string, unknown>>(path);
export const downloadHeldData = (path: string, format: "json" | "html", name: string) =>
  api.download(path, { format } satisfies Query, `${name}.${format}`);

export const REQUEST_TYPES = [
  { value: "CORRECTION", label: "Correct something", description: "A detail the school holds is wrong or out of date" },
  { value: "ACCESS", label: "A copy or an explanation", description: "What is held, why, and who it is shared with" },
  { value: "ERASURE", label: "Erase data", description: "Where no law requires the school to keep it" },
  { value: "GRIEVANCE", label: "A complaint", description: "About how personal data was handled" }
] as const;
export type PrivacyRequestType = (typeof REQUEST_TYPES)[number]["value"];
export const raisePrivacyRequest = (body: ApiBody<"/me/privacy/requests", "post">) =>
  api.post<{ ticketId: string; ticketNumber: string; dueOn: string | null }>("/me/privacy/requests", body);
