import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";
import type { Tone } from "@/common/ui";
import { fullName } from "@/common/utils/format";
import { FOLLOW_UP_HEADER, keepFollowUpCode } from "./followUp";

/* The helpdesk (D-89): queries, requests, complaints, grievances and suggestions. Everyone raises
   tickets in a category; the category's handlers work them. Employees raise at /helpdesk/me,
   students and parents at /me/helpdesk (the same routes); handlers work /helpdesk/tickets. */

/* Ticket types are generated from the API's OpenAPI document (npm run api:types) */
export type TicketType = Schemas["HelpdeskTicket"]["type"];
export type TicketPriority = Schemas["HelpdeskTicket"]["priority"];
export type TicketStatus = Schemas["HelpdeskTicket"]["status"];
export type RaiserGroup = NonNullable<Schemas["HelpdeskTicket"]["raiserGroup"]>;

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
export const PRIORITY_TONES: Record<TicketPriority, Tone> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  URGENT: "danger"
};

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
export const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as TicketStatus[]).map(s => ({
  value: s,
  label: STATUS_LABELS[s]
}));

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

export type Person = Schemas["HelpdeskPerson"];
export type Name = { firstName: string; lastName: string };
export type TicketFile = Schemas["HelpdeskAttachment"];
export type TicketStudent = Schemas["HelpdeskMyTicket"]["student"];

/* GET …/categories as a raiser sees them (never their handlers). SLA disabled (D-89): no hours. */
export type RaisableCategory = Schemas["HelpdeskRaisableCategory"];

export type TimelineKind = Schemas["HelpdeskEvent"]["kind"];
export type TimelineDetails = Schemas["HelpdeskTimelineDetails"];

/* Shared by both views (the raiser's shape, plus what only staff get). Raiser: public messages
   only, author null on their own. Staff: internal notes too; author null on an anonymous
   raiser's messages. */
type StaffMessage = Schemas["HelpdeskMessage"];
type StaffEvent = Schemas["HelpdeskEvent"];
export type TicketMessage = Schemas["HelpdeskMyMessage"] & Partial<Pick<StaffMessage, "isInternal" | "authorId">>;
export type TimelineEvent = Schemas["HelpdeskMyEvent"] & Partial<Pick<StaffEvent, "isPublic" | "actorId">>;

export type Thread = { attachments: TicketFile[]; messages: TicketMessage[]; timeline: TimelineEvent[] };

/* The raiser's view of their own ticket (no internal notes) */
export type RaiserTicket = Schemas["HelpdeskMyTicket"];
export type RaiserTicketDetail = Schemas["HelpdeskMyTicketDetail"];

export type RaiseInput = ApiBody<"/helpdesk/me/tickets", "post">;

/* The raiser's routes under one base: "/helpdesk/me" (employees) or "/me/helpdesk" (portal) */
export const raiserApi = (base: string) => {
  /* The id comes from the address bar: one encoded segment (AUD-127) */
  const ticketPath = (id: string) => `${base}/tickets/${segment(id)}`;
  return {
    base,
    categoriesPath: `${base}/categories`,
    ticketsPath: `${base}/tickets`,
    ticketPath,
    /* An anonymous ticket's follow-up code is kept at once (the files are sent with it next) */
    raise: async (body: RaiseInput) => {
      const res = await api.post<RaiserTicketDetail>(`${base}/tickets`, body);
      if (res.data.reporterToken) keepFollowUpCode(res.data.id, res.data.reporterToken);
      return res;
    },
    /* The anonymous tickets a follow-up code (from another device) opens, besides those known */
    ticketsOfCode: async (code: string) =>
      (await api.get<RaiserTicket[]>(`${base}/tickets`, { limit: 100 }, { headers: { [FOLLOW_UP_HEADER]: code } }))
        .data,
    reply: ({ id, body }: { id: string; body: string }) =>
      api.post<RaiserTicketDetail>(`${ticketPath(id)}/replies`, { body }),
    reopen: ({ id, reason }: { id: string; reason: string }) =>
      api.post<RaiserTicketDetail>(`${ticketPath(id)}/reopening`, { reason }),
    rate: ({ id, rating, comment }: { id: string; rating: number; comment?: string }) =>
      api.post<RaiserTicketDetail>(`${ticketPath(id)}/rating`, comment ? { rating, comment } : { rating }),
    withdraw: ({ id, reason }: { id: string; reason?: string }) =>
      api.post<RaiserTicketDetail>(`${ticketPath(id)}/withdrawal`, reason ? { reason } : {}),
    upload: ({ id, file, messageId }: { id: string; file: File; messageId?: string }) =>
      uploadTo(`${ticketPath(id)}/attachments`, file, messageId),
    fileLink: (id: string, fileId: string) =>
      api.get<Schemas["HelpdeskAttachmentLink"]>(`${ticketPath(id)}/attachments/${segment(fileId)}/download-url`),
    /* The published FAQs for the person's group (HD-08, PO-16, the raise drawer's suggestions) */
    faqsPath: `${base}/faqs`,
    vote: ({ id, helpful }: { id: string; helpful: boolean }) =>
      api.put<ReaderFaq>(`${base}/faqs/${segment(id)}/vote`, { helpful }),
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

export const personName = (p: Name | null | undefined) => fullName(p);
export const studentLabel = (s: TicketStudent) =>
  s?.user ? `${personName(s.user)}${s.admissionNumber ? ` (${s.admissionNumber})` : ""}` : "";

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
export type PickableStudent = Schemas["HelpdeskPickableStudent"];
