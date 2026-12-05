import { useState } from "react";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Alert, Button, Dialog, useToast } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { acknowledgeNotice, useMyPrivacy } from "../api/privacy";
import { NoticeText } from "./NoticeText";

const LATER_KEY = "school.privacyNotice.later";
const laterFor = () => {
  try {
    return sessionStorage.getItem(LATER_KEY);
  } catch {
    return null;
  }
};

/* AUD-034: after sign-in, everyone acknowledges the school's privacy notice once per version.
   "Later" hides it for this browser session; it comes back at the next sign-in. */
export function NoticeGate() {
  const { can } = useAuth();
  const toast = useToast();
  const privacy = useMyPrivacy(can("portal.privacy.read"));
  const [later, setLater] = useState(laterFor);
  const ack = useApiMutation(acknowledgeNotice, { invalidate: ["/me/privacy"] });
  const data = privacy.data;
  const notice = data?.notice;
  if (!data || !notice?.id || !data.published || data.acknowledged || later === notice.id) return null;

  const close = () => {
    try {
      sessionStorage.setItem(LATER_KEY, notice.id!);
    } catch {
      /* private window: hidden until the page reloads */
    }
    setLater(notice.id);
  };

  return (
    <Dialog
      open
      wide
      dirty={false}
      onClose={close}
      title={`${notice.title} (version ${notice.version})`}
      footer={
        <>
          <Button onClick={close}>Read later</Button>
          <Button
            variant="primary"
            loading={ack.isPending}
            onClick={() =>
              ack.mutate(notice.id!, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) })
            }
          >
            I have read this notice
          </Button>
        </>
      }
    >
      <div className="stack">
        <Alert tone="info">
          The school published this notice on {notice.publishedAt ? formatDate(notice.publishedAt) : "—"}. It explains
          what the school holds about you and your family and why. You can read it again any time under My privacy.
        </Alert>
        <NoticeText body={notice.body} />
      </div>
    </Dialog>
  );
}
