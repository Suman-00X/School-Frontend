import { useQuery } from "@tanstack/react-query";
import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { ApiData, ApiQuery, Schemas } from "@/common/api/contract";

export const NOTIFICATION_TYPES = [
  "ANNOUNCEMENT",
  "MESSAGE",
  "ATTENDANCE_ABSENT",
  "ATTENDANCE_MISSED",
  "ATTENDANCE_LOW",
  "RESULTS_PUBLISHED",
  "ADMIT_CARD_ISSUED",
  "INVOICE_ISSUED",
  "PAYMENT_RECEIVED",
  "REFUND_PROCESSED",
  "REFUND_REQUESTED",
  "REFUND_APPROVED",
  "REFUND_REJECTED",
  /* Finance staff: an online payment the gateway reported differently from its order */
  "PAYMENT_REVIEW",
  "FEE_REMINDER",
  "IMPORT_COMPLETED",
  "SUBSTITUTION",
  "HELPDESK",
  /* Administrators: the school reached its monthly SMS, WhatsApp or email limit (AUD-033) */
  "MESSAGING_LIMIT"
] as const satisfies readonly Schemas["Notification"]["type"][];

export type NotificationType = Schemas["Notification"]["type"];

/* GET /me/notifications rows (deliveries and the SMS text are left out by the API); data: links
   for the app (studentId, invoiceId, examId, announcementId, importId, refundId…) */
export type Notification = Schemas["Notification"];
export type InboxFilters = ApiQuery<"/me/notifications">;

export const INBOX_PATH = "/me/notifications";
export const UNREAD_PATH = "/me/notifications/unread-count";
export const INBOX_KEY = "communication.notifications.inbox";

export const markNotification = ({ id, read }: { id: string; read: boolean }) =>
  api.patch<Notification>(`${INBOX_PATH}/${segment(id)}`, { read });

export const markAllRead = () => api.post<ApiData<"/me/notifications/read-all", "post">>(`${INBOX_PATH}/read-all`);

/* The badge count. Polled every minute while the app is visible (there is no push channel). */
export function useUnreadCount() {
  const { can } = useAuth();
  const q = useQuery({
    queryKey: [UNREAD_PATH],
    enabled: can(INBOX_KEY),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }) =>
      (await api.get<ApiData<"/me/notifications/unread-count">>(UNREAD_PATH, undefined, { signal })).data.unread
  });
  return q.data;
}
