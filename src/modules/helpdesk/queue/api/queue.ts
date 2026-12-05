import { api } from "@/common/api";
import {
  uploadTo,
  type Person,
  type RaiserGroup,
  type Thread,
  type TicketPriority,
  type TicketStatus,
  type TicketStudent,
  type TicketType
} from "../../shared/api/helpdesk";

/* GET /helpdesk/tickets: the handlers' queue. An anonymous ticket has raiser, raisedBy and
   raiserGroup null; the API never sends who raised it. */
export const QUEUE_PATH = "/helpdesk/tickets";
export const ticketPath = (id: string) => `${QUEUE_PATH}/${id}`;

/* SLA disabled (D-89): no OVERDUE view, and tickets carry no due times or sla flags */
export type QueueView = "MINE" | "UNASSIGNED" | "OPEN" | "CLOSED" | "ALL";

export type StaffTicket = {
  id: string;
  ticketNumber: string;
  type: TicketType;
  categoryId: string;
  category: { id: string; name: string; allowAnonymous: boolean; isEnabled: boolean } | null;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  raisedBy: string | null;
  raiser: Person | null;
  raiserGroup: RaiserGroup | null;
  isAnonymous: boolean;
  studentId: string | null;
  student: TicketStudent;
  assigneeId: string | null;
  assignee: Person | null;
  assignedAt: string | null;
  resolvedAt: string | null;
  resolver: Person | null;
  resolutionNote: string | null;
  closedAt: string | null;
  reopenCount: number;
  cancelledAt: string | null;
  cancelReason: string | null;
  rating: number | null;
  ratingComment: string | null;
  lastActivityAt: string;
  createdAt: string;
  nextStatuses: TicketStatus[];
  isFinished: boolean;
};

/* handlers: the category's; assignable: who the caller may assign (a helpdesk manager or admin:
   any employee, handler false for those outside the category) */
export type StaffTicketDetail = StaffTicket & Thread & { handlers: Person[]; assignable?: (Person & { handler: boolean })[] };

export type QueueMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  counts: { mine: number; unassigned: number; open: number };
  scope: { manager: boolean; categoryIds: string[] };
};

export const updateTicket = ({ id, ...body }: { id: string; priority?: TicketPriority; type?: TicketType }) => api.patch<StaffTicketDetail>(ticketPath(id), body);
export const assignTicket = ({ id, assigneeId }: { id: string; assigneeId: string | null }) => api.put<StaffTicketDetail>(`${ticketPath(id)}/assignment`, { assigneeId });
export const transferTicket = ({ id, categoryId, note }: { id: string; categoryId: string; note?: string }) =>
  api.post<StaffTicketDetail>(`${ticketPath(id)}/transfer`, note ? { categoryId, note } : { categoryId });
export const setTicketStatus = ({ id, status, note }: { id: string; status: TicketStatus; note?: string }) =>
  api.put<StaffTicketDetail>(`${ticketPath(id)}/status`, note ? { status, note } : { status });
export const replyToTicket = ({ id, body, internal }: { id: string; body: string; internal: boolean }) =>
  api.post<StaffTicketDetail>(`${ticketPath(id)}/replies`, { body, internal });
export const uploadToReply = ({ id, file, messageId }: { id: string; file: File; messageId: string }) => uploadTo(`${ticketPath(id)}/attachments`, file, messageId);
export const ticketFileLink = (id: string, fileId: string) => api.get<{ url: string }>(`${ticketPath(id)}/attachments/${fileId}/download-url`);
