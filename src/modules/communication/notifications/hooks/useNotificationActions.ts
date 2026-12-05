import { useNavigate } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { INBOX_PATH, markNotification, UNREAD_PATH, type Notification } from "../api/notifications";
import { notificationTarget } from "../utils/types";

/* Marking read or unread refreshes the inbox lists and the badge */
export function useMarkNotification() {
  return useApiMutation(markNotification, { invalidate: [INBOX_PATH, UNREAD_PATH] });
}

/* Clicking a notification marks it read, then opens its page (or the detail drawer) */
export function useOpenNotification(onDetail: (n: Notification) => void, after?: () => void) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const mark = useMarkNotification();
  return (n: Notification) => {
    if (!n.readAt) mark.mutate({ id: n.id, read: true });
    after?.();
    const to = notificationTarget(n, can);
    if (to) navigate(to);
    else onDetail(n.readAt ? n : { ...n, readAt: new Date().toISOString() });
  };
}
