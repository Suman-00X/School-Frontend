import { useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Alert, Badge, Button, Card, ErrorState, Page, PageHeader, SkeletonBlock, useToast } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { acknowledgeNotice, myDataPath, useMyPrivacy } from "../api/privacy";
import { GrievanceContact } from "../components/GrievanceContact";
import { HeldData } from "../components/HeldData";
import { NoticeText } from "../components/NoticeText";
import { PrivacyRequestDrawer } from "../components/PrivacyRequestDrawer";

/* My privacy (everyone; AUD-034, AUD-122): the school's notice and my acknowledgement, the
   grievance officer, the data held about me, and a request to the school. Parents find their
   children's consents and data on each child's Privacy page. */
export default function MyPrivacyPage() {
  const { can } = useAuth();
  const toast = useToast();
  const privacy = useMyPrivacy();
  const ack = useApiMutation(acknowledgeNotice, { invalidate: ["/me/privacy"] });
  const [requesting, setRequesting] = useState(false);
  const p = privacy.data;

  return (
    <Page>
      <PageHeader
        title="My privacy"
        actions={
          can("portal.privacy.request") && (
            <Button variant="primary" icon={<MessageSquarePlus />} onClick={() => setRequesting(true)}>
              Make a request
            </Button>
          )
        }
      />
      {privacy.error ? (
        <ErrorState error={privacy.error} onRetry={() => void privacy.refetch()} />
      ) : !p ? (
        <SkeletonBlock lines={10} />
      ) : (
        <div className="stack">
          <Card
            title={p.notice.title}
            subtitle={
              p.published ? (
                <>
                  Version {p.notice.version}, published {formatDate(p.notice.publishedAt)}{" "}
                  {p.acknowledged ? (
                    <Badge tone="success">Read on {formatDate(p.acknowledgedAt)}</Badge>
                  ) : (
                    <Badge tone="warning">Not acknowledged</Badge>
                  )}
                </>
              ) : (
                "The school has not published its own notice yet: this is the template it will adapt"
              )
            }
            actions={
              p.published &&
              !p.acknowledged && (
                <Button
                  size="sm"
                  variant="primary"
                  loading={ack.isPending}
                  onClick={() =>
                    ack.mutate(p.notice.id!, {
                      onSuccess: res => toast.success(res.message),
                      onError: e => toast.error(e)
                    })
                  }
                >
                  I have read this notice
                </Button>
              )
            }
          >
            {!p.published && <Alert tone="warning">Template: to be reviewed by the school.</Alert>}
            <NoticeText body={p.notice.body} />
          </Card>
          <GrievanceContact contact={p.contact} />
          {can("portal.privacy.readData") && (
            <HeldData path={myDataPath} fileName="my-data" title="The data the school holds about me" />
          )}
        </div>
      )}
      {requesting && <PrivacyRequestDrawer onClose={() => setRequesting(false)} />}
    </Page>
  );
}
