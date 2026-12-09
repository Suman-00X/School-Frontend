import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Undo2 } from "lucide-react";
import { errorMessage, isApiError } from "@/common/api";
import { useApiGet } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  DescriptionList,
  Dialog,
  ErrorState,
  FormActions,
  NotFound,
  SkeletonBlock,
  Textarea,
  useToast
} from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import { personName, studentLabel, typeLabel, type RaiserApi, type RaiserTicketDetail } from "../api/helpdesk";
import { FollowUpCodeCard } from "./FollowUpCode";
import { ReplyBox } from "./ReplyBox";
import { PriorityBadge, StarPicker, Stars, TicketStatusBadge } from "./TicketBadges";
import { TicketThread } from "./TicketThread";
import { TicketTimeline } from "./TicketTimeline";
import "./helpdesk.css";

/* HD-02 / PO-16 · One ticket as its raiser sees it: the conversation (no internal notes), a
   reply box while it is being worked on, then reopen (within 7 days of the resolution), rate
   and withdraw. Shared by the staff app (/helpdesk/me) and the portal (/me/helpdesk). */
export function RaiserTicketView({ rapi, ticketId }: { rapi: RaiserApi; ticketId: string }) {
  const toast = useToast();
  const qc = useQueryClient();
  const q = useApiGet<RaiserTicketDetail>(rapi.ticketPath(ticketId));
  const [dialog, setDialog] = useState<"reopen" | "withdraw" | null>(null);
  const t = q.data;

  const refresh = () =>
    qc.invalidateQueries({
      predicate: x => typeof x.queryKey[0] === "string" && x.queryKey[0].startsWith(rapi.ticketsPath)
    });

  if (q.error)
    return isApiError(q.error) && q.error.status === 404 ? (
      <NotFound message="This ticket does not exist or is not yours." />
    ) : (
      <ErrorState error={q.error} onRetry={() => void q.refetch()} />
    );
  if (!t)
    return (
      <Card>
        <SkeletonBlock lines={8} />
      </Card>
    );

  const link = (fileId: string) => rapi.fileLink(t.id, fileId);

  return (
    <div className="hd-ticket">
      <div className="stack">
        <Card>
          <div className="stack-sm">
            <div className="hd-head">
              <span className="hd-number">{t.ticketNumber}</span>
              <TicketStatusBadge status={t.status} />
              <PriorityBadge priority={t.priority} />
              <Badge>{typeLabel(t.type)}</Badge>
              {t.isAnonymous && <Badge tone="info">Anonymous</Badge>}
              <span style={{ marginLeft: "auto" }} className="row">
                {t.canReopen && (
                  <Button size="sm" icon={<RotateCcw />} onClick={() => setDialog("reopen")}>
                    Reopen
                  </Button>
                )}
                {t.canWithdraw && (
                  <Button size="sm" variant="ghost" icon={<Undo2 />} onClick={() => setDialog("withdraw")}>
                    Withdraw
                  </Button>
                )}
              </span>
            </div>
            <h2 className="hd-subject">{t.subject}</h2>
            <p className="small muted">{statusLine(t)}</p>
          </div>
        </Card>

        {t.status === "RESOLVED" || t.status === "CLOSED" ? <Outcome ticket={t} rapi={rapi} onDone={refresh} /> : null}

        <TicketThread
          description={t.description}
          createdAt={t.createdAt}
          ticketFiles={t.attachments}
          messages={t.messages}
          timeline={t.timeline}
          raiserName="You"
          link={link}
        />

        {t.canReply && (
          <ReplyBox
            send={async body => {
              const res = await rapi.reply({ id: t.id, body });
              await refresh();
              toast.success(res.message);
              return [...res.data.messages].reverse().find(m => m.byRaiser)?.id;
            }}
            upload={async (messageId, file) => {
              await rapi.upload({ id: t.id, file, messageId });
              await refresh();
            }}
          />
        )}
      </div>

      <div className="hd-aside">
        <Card title="Details">
          <DescriptionList
            columns={1}
            items={[
              { label: "Category", value: t.category?.name },
              { label: "Type", value: typeLabel(t.type) },
              { label: "About", value: studentLabel(t.student), hidden: !t.student },
              {
                label: "Who sees your name",
                value: t.isAnonymous
                  ? "Nobody: you raised it anonymously, and the school doesn't record who raised it"
                  : "The people handling it"
              },
              { label: "Being handled by", value: personName(t.assignee) || "Not picked up yet" },
              { label: "Raised", value: formatDateTime(t.createdAt) },
              { label: "Resolved", value: formatDateTime(t.resolvedAt), hidden: !t.resolvedAt },
              { label: "Closed", value: formatDateTime(t.closedAt), hidden: !t.closedAt },
              {
                label: "Withdrawn",
                value: `${formatDateTime(t.cancelledAt)}${t.cancelReason ? `: ${t.cancelReason}` : ""}`,
                hidden: !t.cancelledAt
              }
            ]}
          />
        </Card>
        {t.isAnonymous && <FollowUpCodeCard ticketId={t.id} />}
        <Card title="History">
          <TicketTimeline events={t.timeline} raiserName="You" />
        </Card>
      </div>

      <ReasonDialog
        key={dialog ?? "none"}
        open={dialog !== null}
        title={dialog === "reopen" ? `Reopen ${t.ticketNumber}?` : `Withdraw ${t.ticketNumber}?`}
        intro={
          dialog === "reopen"
            ? "Tell the school what is still not right. The ticket goes back to them."
            : "The school stops working on it. You can raise a new ticket later."
        }
        label={dialog === "reopen" ? "What is still not solved" : "Reason"}
        required={dialog === "reopen"}
        confirmLabel={dialog === "reopen" ? "Reopen" : "Withdraw ticket"}
        danger={dialog === "withdraw"}
        onClose={() => setDialog(null)}
        onConfirm={async reason => {
          const res =
            dialog === "reopen"
              ? await rapi.reopen({ id: t.id, reason })
              : await rapi.withdraw({ id: t.id, reason: reason || undefined });
          await refresh();
          toast.success(res.message);
          setDialog(null);
        }}
      />
    </div>
  );
}

/* One line under the subject: where the ticket stands, in the raiser's words */
function statusLine(t: RaiserTicketDetail) {
  switch (t.status) {
    case "OPEN":
      return `Raised ${formatDateTime(t.createdAt)} in ${t.category?.name}. The school will reply here.`;
    case "IN_PROGRESS":
      return `${personName(t.assignee) || "The school"} is working on it.`;
    case "ON_HOLD":
      return "The school needs something from you: please read the last note and reply.";
    case "REOPENED":
      return "You reopened it; the school will look at it again.";
    case "RESOLVED":
      return t.canReopen ? `Resolved. Not solved? Reopen it until ${formatDateTime(t.reopenUntil)}.` : "Resolved.";
    case "CLOSED":
      return `Closed ${formatDateTime(t.closedAt)}.`;
    case "CANCELLED":
      return `You withdrew it on ${formatDateTime(t.cancelledAt)}.`;
  }
}

/* The resolution, and the raiser's rating (once) */
function Outcome({
  ticket: t,
  rapi,
  onDone
}: {
  ticket: RaiserTicketDetail;
  rapi: RaiserApi;
  onDone: () => Promise<unknown>;
}) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rate = async () => {
    if (!rating) return setError("Pick 1 to 5 stars.");
    setBusy(true);
    setError(null);
    try {
      const res = await rapi.rate({ id: t.id, rating, comment: comment.trim() || undefined });
      await onDone();
      toast.success(res.message);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={t.resolutionNote ? "How it was resolved" : "Closed"}
      subtitle={t.resolver ? `${personName(t.resolver)}, ${formatDateTime(t.resolvedAt)}` : undefined}
    >
      <div className="stack">
        {t.resolutionNote && <p style={{ whiteSpace: "pre-wrap" }}>{t.resolutionNote}</p>}
        {t.rating ? (
          <div className="stack-sm">
            <div className="row">
              <span className="small muted">Your rating</span>
              <Stars value={t.rating} />
            </div>
            {t.ratingComment && (
              <p className="small" style={{ whiteSpace: "pre-wrap" }}>
                {t.ratingComment}
              </p>
            )}
          </div>
        ) : t.canRate ? (
          <div className="stack-sm">
            <div className="section-title">How satisfied are you?</div>
            <StarPicker value={rating} onChange={setRating} disabled={busy} />
            <Textarea
              aria-label="Comment"
              rows={2}
              maxLength={1000}
              placeholder="Anything to add (optional)"
              value={comment}
              onChange={e => setComment(e.target.value)}
            />
            <FormActions error={error}>
              <Button variant="primary" loading={busy} onClick={() => void rate()}>
                Send rating
              </Button>
            </FormActions>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/* Reopen (reason required) or withdraw (reason optional). Give it a key so it starts empty. */
function ReasonDialog({
  open,
  title,
  intro,
  label,
  required,
  confirmLabel,
  danger,
  onClose,
  onConfirm
}: {
  open: boolean;
  title: string;
  intro: string;
  label: string;
  required: boolean;
  confirmLabel: string;
  danger?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (required && !reason.trim()) return setError("Please say why");
    setBusy(true);
    setFormError(null);
    try {
      await onConfirm(reason.trim());
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      dirty={!!reason.trim()}
      title={title}
      footerStatus={formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={() => void submit()}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="stack-sm">
        <p>{intro}</p>
        <Textarea
          label={label}
          required={required}
          rows={3}
          maxLength={required ? 2000 : 500}
          autoFocus
          value={reason}
          error={error}
          hint={required ? undefined : "Optional"}
          onChange={e => {
            setReason(e.target.value);
            setError(null);
          }}
        />
      </div>
    </Dialog>
  );
}
