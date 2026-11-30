import { api } from "@/common/api";
import type { Tone } from "@/common/ui";

/* The helpdesk (D-89): queries, requests, complaints, grievances and suggestions. Everyone raises
   tickets in a category; the category's handlers work them. Employees raise at /helpdesk/me,
   students and parents at /me/helpdesk (the same routes); handlers work /helpdesk/tickets. */

export type TicketType = "QUERY" | "REQUEST" | "COMPLAINT" | "GRIEVANCE" | "SUGGESTION";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "ON_HOLD" | "RESOLVED" | "CLOSED" | "REOPENED" | "CANCELLED";
export type RaiserGroup = "PARENT" | "STUDENT" | "TEACHER" | "STAFF";

export const TICKET_TYPES: { value: TicketType; label: string; description: string }[] = [
  { value: "QUERY", label: "Query", description: "A question for the school" },
  { value: "REQUEST", label: "Request", description: "Something you need done" },
  { value: "COMPLAINT", label: "Complaint", description: "Something went wrong" },
  { value: "GRIEVANCE", label: "Grievance", description: "Unfair treatment or a serious concern" },
  { value: "SUGGESTION", label: "Suggestion", description: "An idea to make things better" }
];
export const typeLabel = (t: TicketType | string) => TICKET_TYPES.find(o => o.value === t)?.label ?? t;

export const TICKET_PRIORITIES: { value: TicketPriority; label: string; description: string }[] = [
  { value: "LOW", label: "Low", description: "Whenever convenient" },
  { value: "MEDIUM", label: "Medium", description: "The usual" },
  { value: "HIGH", label: "High", description: "Soon, please" },
  { value: "URGENT", label: "Urgent", description: "Needs attention today" }
];
export const priorityLabel = (p: TicketPriority | string) => TICKET_PRIORITIES.find(o => o.value === p)?.label ?? p;
export const PRIORITY_TONES: Record<TicketPriority, Tone> = { LOW: "neutral", MEDIUM: "info", HIGH: "warning", URGENT: "danger" };

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  ON_HOLD: "On hold",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  REOPENED: "Reopened",
  CANCELLED: "Withdrawn"
};
export const STATUS_TONES: Record<TicketStatus, Tone> = {
  OPEN: "info",
  IN_PROGRESS: "primary",
  ON_HOLD: "warning",
  RESOLVED: "success",
  CLOSED: "neutral",
  REOPENED: "danger",
  CANCELLED: "neutral"
};
export const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as TicketStatus[]).map(s => ({ value: s, label: STATUS_LABELS[s] }));

export const RAISER_GROUPS: { value: RaiserGroup; label: string; description: string }[] = [
  { value: "PARENT", label: "Parents", description: "In the portal" },
  { value: "STUDENT", label: "Students", description: "In the portal" },
  { value: "TEACHER", label: "Teachers", description: "Teaching staff" },
  { value: "STAFF", label: "Non-teaching staff", description: "Office, accounts, managers, the principal" }
];
export const groupLabel = (g: string) => RAISER_GROUPS.find(o => o.value === g)?.label ?? g;

/* A resolved ticket can be reopened (and closes itself) after this many days */
export const REOPEN_DAYS = 7;

export const ATTACH_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.webp";
export const ATTACH_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACH_HINT = "PDF, Office, text or an image, up to 10 MB each";
/* Files on the ticket itself (the raiser's) and on one reply */
export const MAX_TICKET_FILES = 10;
export const MAX_REPLY_FILES = 5;

export type Person = { id: string; firstName: string; lastName: string; role: string };
export type Name = { firstName: string; lastName: string };
export type TicketFile = { id: string; fileName: string; contentType: string; size: number; createdAt: string };
export type TicketStudent = { id: string; admissionNumber: string | null; user: Name | null } | null;

/* GET …/categories as a raiser sees them (never their handlers). SLA disabled (D-89): no hours. */
export type RaisableCategory = {
  id: string;
  name: string;
  description: string | null;
  allowAnonymous: boolean;
};

export type TimelineKind =
  | "CREATED"
  | "ASSIGNED"
  | "UNASSIGNED"
  | "STATUS_CHANGED"
  | "TRANSFERRED"
  | "PRIORITY_CHANGED"
  | "TYPE_CHANGED"
  | "REOPENED"
  | "RATED"
  | "WITHDRAWN"
  | "AUTO_CLOSED";

export type TimelineDetails = {
  from?: string;
  to?: string;
  note?: string;
  auto?: boolean;
  name?: string;
  rating?: number;
  days?: number;
};

/* Shared by both views. Raiser: public messages only, author null on their own.
   Staff: internal notes too; author null on an anonymous raiser's messages. */
export type TicketMessage = {
  id: string;
  body: string;
  byRaiser: boolean;
  isInternal?: boolean;
  authorId?: string | null;
  author: (Name & { id?: string; role?: string }) | null;
  createdAt: string;
  attachments: TicketFile[];
};

export type TimelineEvent = {
  id: string;
  kind: TimelineKind;
  byRaiser: boolean;
  isPublic?: boolean;
  actorId?: string | null;
  actor: (Name & { id?: string; role?: string }) | null;
  details: TimelineDetails;
  createdAt: string;
};

export type Thread = { attachments: TicketFile[]; messages: TicketMessage[]; timeline: TimelineEvent[] };

/* The raiser's view of their own ticket (no internal notes) */
export type RaiserTicket = {
  id: string;
  ticketNumber: string;
  type: TicketType;
  categoryId: string;
  category: { id: string; name: string } | null;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  isAnonymous: boolean;
  studentId: string | null;
  student: TicketStudent;
  assignee: Name | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  resolver: Name | null;
  closedAt: string | null;
  reopenCount: number;
  cancelledAt: string | null;
  cancelReason: string | null;
  rating: number | null;
  ratingComment: string | null;
  ratedAt: string | null;
  lastActivityAt: string;
  createdAt: string;
  canReply: boolean;
  canWithdraw: boolean;
  canReopen: boolean;
  reopenUntil: string | null;
  canRate: boolean;
};

export type RaiserTicketDetail = RaiserTicket & Thread;

export type RaiseInput = {
  categoryId: string;
  type: TicketType;
  priority: TicketPriority;
  subject: string;
  description: string;
  studentId?: string;
  isAnonymous?: boolean;
};

/* The raiser's routes under one base: "/helpdesk/me" (employees) or "/me/helpdesk" (portal) */
export const raiserApi = (base: string) => {
  const ticketPath = (id: string) => `${base}/tickets/${id}`;
  return {
    base,
    categoriesPath: `${base}/categories`,
    ticketsPath: `${base}/tickets`,
    ticketPath,
    raise: (body: RaiseInput) => api.post<RaiserTicketDetail>(`${base}/tickets`, body),
    reply: ({ id, body }: { id: string; body: string }) => api.post<RaiserTicketDetail>(`${ticketPath(id)}/replies`, { body }),
    reopen: ({ id, reason }: { id: string; reason: string }) => api.post<RaiserTicketDetail>(`${ticketPath(id)}/reopening`, { reason }),
    rate: ({ id, rating, comment }: { id: string; rating: number; comment?: string }) =>
      api.post<RaiserTicketDetail>(`${ticketPath(id)}/rating`, comment ? { rating, comment } : { rating }),
    withdraw: ({ id, reason }: { id: string; reason?: string }) => api.post<RaiserTicketDetail>(`${ticketPath(id)}/withdrawal`, reason ? { reason } : {}),
    upload: ({ id, file, messageId }: { id: string; file: File; messageId?: string }) => uploadTo(`${ticketPath(id)}/attachments`, file, messageId),
    fileLink: (id: string, fileId: string) => api.get<{ url: string }>(`${ticketPath(id)}/attachments/${fileId}/download-url`),
    /* The published FAQs for the person's group (HD-08, PO-16, the raise drawer's suggestions) */
    faqsPath: `${base}/faqs`,
    vote: ({ id, helpful }: { id: string; helpful: boolean }) => api.put<ReaderFaq>(`${base}/faqs/${id}/vote`, { helpful }),
    /* Employees only: the students a ticket may be about */
    studentsPath: `${base}/students`
  };
};
export type RaiserApi = ReturnType<typeof raiserApi>;

export const EMPLOYEE_BASE = "/helpdesk/me";
export const PORTAL_BASE = "/me/helpdesk";

/* One file per upload; messageId (sent before the file) puts it on a reply */
export const uploadTo = (path: string, file: File, messageId?: string) => {
  const form = new FormData();
  if (messageId) form.append("messageId", messageId);
  form.append("file", file);
  return api.upload<TicketFile>(path, form);
};

export const personName = (p: Name | null | undefined) => (p ? `${p.firstName} ${p.lastName}`.trim() : "");
export const studentLabel = (s: TicketStudent) => (s?.user ? `${personName(s.user)}${s.admissionNumber ? ` (${s.admissionNumber})` : ""}` : "");

/* SLA disabled (D-89): hoursLabel() and the raise form's "first reply within…" hint are gone */

/* GET {base}/faqs: a published FAQ as readers see it (plain-text answer, blank lines between
   paragraphs). myVote: their "Was this helpful?" answer, null when not given. */
export type ReaderFaq = {
  id: string;
  question: string;
  answer: string;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  updatedAt: string;
  myVote: boolean | null;
};

/* GET /helpdesk/me/students?q=: a student staff may raise a ticket about (a teacher's sections;
   other employees: anyone enrolled this year) */
export type PickableStudent = { id: string; admissionNumber: string; firstName: string; lastName: string; section: string };
