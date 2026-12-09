import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";
import { uploadTo } from "../../shared/api/helpdesk";

/* GET /helpdesk/tickets: the handlers' queue. An anonymous ticket has raiser, raisedBy and
   raiserGroup null; the API never sends who raised it. */
export const QUEUE_PATH = "/helpdesk/tickets";
export const ticketPath = (id: string) => `${QUEUE_PATH}/${segment(id)}`;

/* SLA disabled (D-89): no OVERDUE view, and tickets carry no due times or sla flags */
export type QueueView = "MINE" | "UNASSIGNED" | "OPEN" | "CLOSED" | "ALL";

export type StaffTicket = Schemas["HelpdeskTicket"];

/* handlers: the category's; assignable: who the caller may assign (a helpdesk manager or admin:
   any employee, handler false for those outside the category) */
export type StaffTicketDetail = Schemas["HelpdeskTicketDetail"];

export type QueueMeta = Schemas["HelpdeskQueueMeta"];

type Path = "/helpdesk/tickets/{ticketId}";
export type TicketChanges = ApiBody<Path, "patch">;
export type TicketTransfer = ApiBody<`${Path}/transfer`, "post">;
export type TicketStatusChange = ApiBody<`${Path}/status`, "put">;
export type TicketReply = ApiBody<`${Path}/replies`, "post">;
export const updateTicket = ({ id, ...body }: { id: string } & TicketChanges) =>
  api.patch<StaffTicketDetail>(ticketPath(id), body);
export const assignTicket = ({ id, assigneeId }: { id: string } & ApiBody<`${Path}/assignment`, "put">) =>
  api.put<StaffTicketDetail>(`${ticketPath(id)}/assignment`, { assigneeId });
export const transferTicket = ({ id, categoryId, note }: { id: string } & TicketTransfer) =>
  api.post<StaffTicketDetail>(`${ticketPath(id)}/transfer`, note ? { categoryId, note } : { categoryId });
export const setTicketStatus = ({ id, status, note }: { id: string } & TicketStatusChange) =>
  api.put<StaffTicketDetail>(`${ticketPath(id)}/status`, note ? { status, note } : { status });
export const replyToTicket = ({ id, body, internal }: { id: string } & TicketReply) =>
  api.post<StaffTicketDetail>(`${ticketPath(id)}/replies`, { body, internal });
export const uploadToReply = ({ id, file, messageId }: { id: string; file: File; messageId: string }) =>
  uploadTo(`${ticketPath(id)}/attachments`, file, messageId);
export const ticketFileLink = (id: string, fileId: string) =>
  api.get<Schemas["HelpdeskAttachmentLink"]>(`${ticketPath(id)}/attachments/${segment(fileId)}/download-url`);
