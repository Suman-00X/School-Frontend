import { api } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import type { Tone } from "@/common/ui";
import type { ApiBody } from "@/common/api/contract";
import { fullName } from "@/common/utils/format";

/* GET /academics/behaviour-remarks (header's year) and the portal's /me/students/:id/behaviour-remarks */
export type RemarkKind = "APPRECIATION" | "NOTE" | "CONCERN" | "INCIDENT";
export type RemarkSeverity = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
export type CategoryPolarity = "POSITIVE" | "NEGATIVE" | "NEUTRAL";
export type FollowUpStatus = "OPEN" | "DONE" | "CANCELLED";

export type RemarkPerson = { id: string; firstName: string; lastName: string; role: string };

/* A follow-up shared with the family (portal): no note, no outcome */
export type SharedFollowUp = {
  id: string;
  actionType: string;
  dueDate: string | null;
  status: FollowUpStatus;
  completedAt: string | null;
};

export type BehaviourRemark = {
  id: string;
  academicYearId: string;
  studentId: string;
  sectionId: string;
  occurredOn: string;
  kind: RemarkKind;
  /* Concerns and incidents only */
  severity: RemarkSeverity | null;
  categoryId: string;
  category: {
    id: string;
    key: string | null;
    label: string;
    polarity: CategoryPolarity;
    deactivatedAt: string | null;
  } | null;
  /* Merit points: earned (appreciation), lost (concern, incident), none (note) */
  points: number;
  /* Hidden from the student and the parents */
  staffOnly: boolean;
  remark: string;
  actionTaken: string | null;
  recordedBy: string;
  recorder: RemarkPerson | null;
  acknowledgedAt: string | null;
  acknowledger: RemarkPerson | null;
  student: {
    id: string;
    admissionNumber: string;
    studentCode: string;
    user: { firstName: string; lastName: string };
  } | null;
  /* Staff API only: the author, the principal or an admin */
  canEdit?: boolean;
  /* Staff list only */
  openFollowUps?: number;
  /* Portal only: the follow-ups shared with the family */
  followUps?: SharedFollowUp[];
  createdAt: string;
  updatedAt: string;
};

export type FollowUp = {
  id: string;
  remarkId: string;
  studentId: string;
  actionType: string;
  note: string | null;
  assignedTo: string;
  assignee: RemarkPerson | null;
  dueDate: string | null;
  status: FollowUpStatus;
  outcome: string | null;
  completedAt: string | null;
  completer: RemarkPerson | null;
  sharedWithFamily: boolean;
  createdBy: string;
  creator: RemarkPerson | null;
  overdue: boolean;
  canChange: boolean;
  createdAt: string;
  /* The follow-ups list only */
  student?: { id: string; admissionNumber: string; user: { firstName: string; lastName: string } } | null;
  remark?: {
    id: string;
    kind: RemarkKind;
    severity: RemarkSeverity | null;
    occurredOn: string;
    sectionId: string;
    staffOnly: boolean;
    remark: string;
    category: { id: string; label: string } | null;
  } | null;
};

export type StaffNote = {
  id: string;
  body: string;
  writtenBy: string;
  writer: RemarkPerson | null;
  createdAt: string;
  canRemove: boolean;
};

/* GET /academics/behaviour-remarks/:id: the entry with its follow-ups and staff notes */
export type RemarkDetail = Omit<BehaviourRemark, "followUps"> & { followUps: FollowUp[]; notes: StaffNote[] };

export type Points = { net: number; earned: number; lost: number };

export type BehaviourSummary = {
  counts: Record<RemarkKind, number>;
  total: number;
  unacknowledged: number;
  lastOn: string | null;
  points: Points;
};

export type BehaviourCategory = {
  id: string;
  key: string | null;
  label: string;
  description: string | null;
  polarity: CategoryPolarity;
  defaultPoints: number;
  sortOrder: number;
  active: boolean;
  /* Entries using it (in use: deactivate, don't remove) */
  inUse: number;
};

export type RemarkInput = ApiBody<"/academics/behaviour-remarks", "post">;
export type RemarkChanges = ApiBody<"/academics/behaviour-remarks/{remarkId}", "patch">;
export type MonthPoint = {
  month: string;
  counts: Record<RemarkKind, number>;
  total: number;
  earned: number;
  lost: number;
  net: number;
};

export type BehaviourTrends = {
  scope: "SCHOOL" | "CLASS" | "SECTION" | "STUDENT";
  from: string;
  to: string;
  totals: { counts: Record<RemarkKind, number>; total: number; points: Points };
  monthly: MonthPoint[];
  byCategory: {
    categoryId: string;
    label: string;
    polarity: CategoryPolarity;
    count: number;
    appreciations: number;
    notes: number;
    concerns: number;
    incidents: number;
    earned: number;
    lost: number;
    net: number;
  }[];
  bySeverity: Record<RemarkSeverity, number>;
  /* Staff only, not for one student */
  studentsToWatch?: {
    from: string;
    to: string;
    days: number;
    students: {
      studentId: string;
      name: string;
      admissionNumber: string | null;
      sectionId: string;
      sectionName: string | null;
      recent: number;
      previous: number;
      change: number;
      lastOn: string;
    }[];
  } | null;
};

export type LeaderboardRow = {
  rank: number;
  studentId: string;
  name: string;
  admissionNumber: string | null;
  rollNumber: string | null;
  sectionId: string;
  sectionName: string | null;
  net: number;
  earned: number;
  lost: number;
  appreciations: number;
  concerns: number;
  incidents: number;
};

export const BEHAVIOUR_PATH = "/academics/behaviour-remarks";
export const CATEGORIES_PATH = "/academics/behaviour-categories";
export const FOLLOW_UPS_PATH = "/academics/behaviour-follow-ups";
export const remarkPath = (id: string) => `${BEHAVIOUR_PATH}/${id}`;
export const summaryPath = (studentId: string) => `${BEHAVIOUR_PATH}/students/${studentId}/summary`;
export const TRENDS_PATH = `${BEHAVIOUR_PATH}/trends`;
export const LEADERBOARD_PATH = `${BEHAVIOUR_PATH}/leaderboard`;

export const REMARK_KINDS: { value: RemarkKind; label: string; tone: Tone; description: string }[] = [
  { value: "APPRECIATION", label: "Appreciation", tone: "success", description: "Something done well, worth praising" },
  { value: "NOTE", label: "Note", tone: "info", description: "An observation for the family to know" },
  { value: "CONCERN", label: "Concern", tone: "warning", description: "Behaviour to work on; parents acknowledge it" },
  { value: "INCIDENT", label: "Serious incident", tone: "danger", description: "A serious breach of discipline" }
];
export const KIND_OF = Object.fromEntries(REMARK_KINDS.map(k => [k.value, k])) as Record<
  RemarkKind,
  (typeof REMARK_KINDS)[number]
>;

/* Kinds that need a severity (the API rejects one on the others) */
export const NEGATIVE_KINDS: RemarkKind[] = ["CONCERN", "INCIDENT"];

export const SEVERITIES: { value: RemarkSeverity; label: string; tone: Tone; description: string }[] = [
  { value: "LOW", label: "Low", tone: "neutral", description: "A first or minor slip" },
  { value: "MODERATE", label: "Moderate", tone: "warning", description: "Needs watching" },
  { value: "HIGH", label: "High", tone: "danger", description: "Principal and class teacher are told" },
  { value: "CRITICAL", label: "Critical", tone: "danger", description: "Needs action today" }
];
export const SEVERITY_OF = Object.fromEntries(SEVERITIES.map(s => [s.value, s])) as Record<
  RemarkSeverity,
  (typeof SEVERITIES)[number]
>;

export const POLARITIES: { value: CategoryPolarity; label: string; description: string }[] = [
  { value: "NEUTRAL", label: "Any entry", description: "Praise or a problem" },
  { value: "POSITIVE", label: "Praise only", description: "Appreciation and notes" },
  { value: "NEGATIVE", label: "Problems only", description: "Concerns, incidents and notes" }
];

/* Which kinds a category suits (the API's POLARITY_KINDS) */
export const suits = (polarity: CategoryPolarity, kind: RemarkKind) =>
  polarity === "NEUTRAL" ||
  kind === "NOTE" ||
  (polarity === "POSITIVE" ? kind === "APPRECIATION" : kind !== "APPRECIATION");

export const MAX_POINTS = 50;

/* +1 earned, -1 lost, 0 none */
export const pointsSign = (kind: RemarkKind) => (kind === "APPRECIATION" ? 1 : kind === "NOTE" ? 0 : -1);

/* "+3", "−2", "0" */
export const formatPoints = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

/* "2026-07" -> "Jul" */
const MONTH = new Intl.DateTimeFormat(undefined, { month: "short" });
export const monthShort = (month: string) => MONTH.format(new Date(`${month}-01T00:00:00`));

export const FOLLOW_UP_STATUSES: { value: FollowUpStatus; label: string; tone: Tone }[] = [
  { value: "OPEN", label: "Open", tone: "warning" },
  { value: "DONE", label: "Done", tone: "success" },
  { value: "CANCELLED", label: "Cancelled", tone: "neutral" }
];
export const FOLLOW_UP_STATUS_OF = Object.fromEntries(FOLLOW_UP_STATUSES.map(s => [s.value, s])) as Record<
  FollowUpStatus,
  (typeof FOLLOW_UP_STATUSES)[number]
>;

/* Suggestions; the school may type its own */
export const ACTION_TYPES = [
  "Parent call",
  "Parent meeting",
  "Counselling",
  "Detention",
  "Warning letter",
  "Suspension",
  "Other"
].map(v => ({ value: v, label: v }));

export const personName = (p: RemarkPerson | null | undefined) => (p ? fullName(p) : "—");

export const useBehaviourSummary = (studentId: string | null) =>
  useApiGet<BehaviourSummary>(studentId ? summaryPath(studentId) : null);

export const useRemarkDetail = (remarkId: string | null) =>
  useApiGet<RemarkDetail>(remarkId ? remarkPath(remarkId) : null);

/* Active categories (teachers); all of them with includeInactive (management) */
export const useBehaviourCategories = (includeInactive = false) =>
  useApiGet<BehaviourCategory[]>(CATEGORIES_PATH, includeInactive ? { includeInactive: "true" } : undefined);

export const useAssignees = (enabled = true) =>
  useApiGet<RemarkPerson[]>(enabled ? `${FOLLOW_UPS_PATH}/assignees` : null);

export const createRemark = (body: RemarkInput) => api.post<BehaviourRemark>(BEHAVIOUR_PATH, body);
export const updateRemark = ({ id, ...body }: RemarkChanges & { id: string }) =>
  api.patch<BehaviourRemark>(remarkPath(id), body);
export const deleteRemark = (id: string) => api.delete<null>(remarkPath(id));

export const addNote = ({
  remarkId,
  body
}: ApiBody<"/academics/behaviour-remarks/{remarkId}/notes", "post"> & { remarkId: string }) =>
  api.post<StaffNote>(`${remarkPath(remarkId)}/notes`, { body });
export const removeNote = ({ remarkId, noteId }: { remarkId: string; noteId: string }) =>
  api.delete<null>(`${remarkPath(remarkId)}/notes/${noteId}`);

export type FollowUpInput = ApiBody<"/academics/behaviour-remarks/{remarkId}/follow-ups", "post">;
export type FollowUpChanges = ApiBody<"/academics/behaviour-follow-ups/{followUpId}", "patch">;
export const addFollowUp = ({ remarkId, ...body }: FollowUpInput & { remarkId: string }) =>
  api.post<FollowUp>(`${remarkPath(remarkId)}/follow-ups`, body);
export const updateFollowUp = ({ id, ...body }: FollowUpChanges & { id: string }) =>
  api.patch<FollowUp>(`${FOLLOW_UPS_PATH}/${id}`, body);

/* The page always says the polarity and default points */
export type CategoryInput = ApiBody<"/academics/behaviour-categories", "post"> & {
  polarity: CategoryPolarity;
  defaultPoints: number;
};
export type CategoryChanges = ApiBody<"/academics/behaviour-categories/{categoryId}", "patch">;
export const createCategory = (body: CategoryInput) => api.post<BehaviourCategory>(CATEGORIES_PATH, body);
export const updateCategory = ({ id, ...body }: CategoryChanges & { id: string }) =>
  api.patch<BehaviourCategory>(`${CATEGORIES_PATH}/${id}`, body);
export const reorderCategories = (
  categoryIds: ApiBody<"/academics/behaviour-categories/order", "put">["categoryIds"]
) => api.put<BehaviourCategory[]>(`${CATEGORIES_PATH}/order`, { categoryIds });
export const deleteCategory = (id: string) => api.delete<null>(`${CATEGORIES_PATH}/${id}`);
