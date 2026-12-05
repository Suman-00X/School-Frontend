import { useState } from "react";
import { ArrowRight, BellOff } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiList } from "@/common/hooks";
import { ButtonLink, Card, EmptyState, SkeletonBlock } from "@/common/ui";
import { INBOX_PATH, type Notification } from "../api/notifications";
import { NotificationDrawer, NotificationRow } from "./NotificationList";
import { useOpenNotification } from "../hooks/useNotificationActions";

/* Home: the four latest notices (announcements, fee reminders, messages), opened like in the bell */
export function LatestNotices() {
  const { can } = useAuth();
  const enabled = can("communication.notifications.inbox");
  const latest = useApiList<Notification>(INBOX_PATH, { limit: 4 }, { enabled });
  const [detail, setDetail] = useState<Notification | null>(null);
  const openOne = useOpenNotification(setDetail);
  if (!enabled) return null;
  return (
    <Card
      title="Latest notices"
      footer={
        <ButtonLink variant="link" to={INBOX_PATH}>
          All notifications <ArrowRight size={14} />
        </ButtonLink>
      }
    >
      {latest.isLoading ? (
        <SkeletonBlock lines={4} />
      ) : latest.error ? (
        <p className="muted">Couldn't load your notifications.</p>
      ) : !latest.rows?.length ? (
        <EmptyState icon={<BellOff />} title="Nothing new" />
      ) : (
        <ul className="notif-list">
          {latest.rows.map(n => (
            <NotificationRow key={n.id} n={n} onOpen={openOne} compact />
          ))}
        </ul>
      )}
      <NotificationDrawer n={detail} onClose={() => setDetail(null)} />
    </Card>
  );
}
