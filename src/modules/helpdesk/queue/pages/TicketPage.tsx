import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, CheckCircle2, PauseCircle, PlayCircle, UserCheck, XCircle } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiMutation } from "@/common/hooks";
import { DrillHeader } from "@/common/layout/ShellHeader";
import {
  Badge,
  Button,
  Card,
  DescriptionList,
  ErrorState,
  Field,
  NotFound,
  Page,
  Select,
  SkeletonBlock,
  roleLabel,
  useToast
} from "@/common/ui";
import { formatDateTime, relativeTime } from "@/common/utils/format";
import {
  STATUS_LABELS,
  TICKET_PRIORITIES,
  TICKET_TYPES,
  groupLabel,
  personName,
  studentLabel,
  type TicketPriority,
  type TicketStatus,
  type TicketType
} from "../../shared/api/helpdesk";
import { ReplyBox } from "../../shared/components/ReplyBox";
import { PriorityBadge, Stars, TicketStatusBadge } from "../../shared/components/TicketBadges";
import { TicketThread } from "../../shared/components/TicketThread";
import { TicketTimeline } from "../../shared/components/TicketTimeline";
import "../../shared/components/helpdesk.css";
import { StatusDialog, TransferDialog } from "../components/TicketDialogs";
import {
  QUEUE_PATH,
  assignTicket,
  replyToTicket,
  ticketFileLink,
  ticketPath,
  updateTicket,
  uploadToReply,
  type StaffTicketDetail,
  type TicketStatusChange
} from "../api/queue";

const ACTIVE: TicketStatus[] = ["OPEN", "IN_PROGRESS", "ON_HOLD", "REOPENED"];

const MOVE_BUTTONS: Record<string, { label: string; icon: typeof PlayCircle }> = {
  IN_PROGRESS: { label: "In progress", icon: PlayCircle },
  ON_HOLD: { label: "Put on hold", icon: PauseCircle },
  RESOLVED: { label: "Resolve", icon: CheckCircle2 },
  CLOSED: { label: "Close", icon: XCircle }
};

/* HD-04 · One ticket, for its handlers (a typical case-management case view): the header line with the
   number, status and priority; on the left the description, files and conversation with
   a Reply / Internal note box; on the right its properties (category with Transfer, type,
   priority, assignee with "Assign to me", status moves), the raiser (or "Anonymous"), the
   student it is about, its dates and the timeline. (SLA disabled, D-89: no due times.) */
export default function TicketPage() {
  const { ticketId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const { me, can } = useAuth();
  const myId = me?.account.id;
  const q = useApiGet<StaffTicketDetail>(ticketPath(ticketId));
  const [move, setMove] = useState<TicketStatusChange["status"] | null>(null);
  const [transferring, setTransferring] = useState(false);
  const update = useApiMutation(updateTicket, { invalidate: [QUEUE_PATH] });
  const assign = useApiMutation(assignTicket, { invalidate: [QUEUE_PATH] });
  const t = q.data;

  const header = (
    <DrillHeader
      back="/helpdesk/queue"
      backLabel="Back to the queue"
      title={
        <span
          style={{
            display: "inline-block",
            maxWidth: "min(520px, 55vw)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            verticalAlign: "bottom"
          }}
        >
          {t ? `${t.ticketNumber} · ${t.subject}` : "Ticket"}
        </span>
      }
    />
  );

  if (q.error)
    return (
      <Page>
        {header}
        {isApiError(q.error) && q.error.status === 404 ? (
          <NotFound message="This ticket does not exist or is not in your queue." />
        ) : (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        )}
      </Page>
    );
  if (!t)
    return (
      <Page>
        {header}
        <Card>
          <SkeletonBlock lines={10} />
        </Card>
      </Page>
    );

  const active = ACTIVE.includes(t.status);
  const raiserName = t.isAnonymous ? "Anonymous raiser" : personName(t.raiser) || "Raiser";
  const assignable = t.assignable ?? t.handlers.map(h => ({ ...h, handler: true }));
  /* "Assign to me" for a handler, and for a helpdesk manager or admin (any employee may be chosen) */
  const iCanTake = !!myId && assignable.some(h => h.id === myId);
  const refresh = () =>
    qc.invalidateQueries({ predicate: x => typeof x.queryKey[0] === "string" && x.queryKey[0].startsWith(QUEUE_PATH) });
  const done = (res: { message: string }) => toast.success(res.message);

  const handlerOptions = assignable.map(h => ({
    value: h.id,
    label: personName(h),
    description: h.handler ? roleLabel(h.role) : `${roleLabel(h.role)} · not a handler of this category`
  }));
  /* An assignee who no longer handles the category (and can't be chosen now) still shows as chosen */
  if (t.assignee && !assignable.some(h => h.id === t.assigneeId))
    handlerOptions.unshift({ value: t.assignee.id, label: personName(t.assignee), description: "No longer a handler" });
  const outsiders = assignable.some(h => !h.handler);

  return (
    <Page>
      {header}
      <div className="hd-ticket">
        <div className="stack">
          <Card>
            <div className="stack-sm">
              <div className="hd-head">
                <span className="hd-number">{t.ticketNumber}</span>
                <TicketStatusBadge status={t.status} />
                <PriorityBadge priority={t.priority} />
                {t.isAnonymous && <Badge tone="info">Anonymous</Badge>}
                {/* SLA disabled (D-89): the overdue badge and due time */}
              </div>
              <h2 className="hd-subject">{t.subject}</h2>
              <p className="small muted">
                {t.category?.name} · raised {relativeTime(t.createdAt)} by {raiserName}
                {t.reopenCount ? ` · reopened ${t.reopenCount === 1 ? "once" : `${t.reopenCount} times`}` : ""}
              </p>
            </div>
          </Card>

          <TicketThread
            description={t.description}
            createdAt={t.createdAt}
            ticketFiles={t.attachments}
            messages={t.messages}
            timeline={t.timeline}
            raiserName={raiserName}
            link={fileId => ticketFileLink(t.id, fileId)}
          />

          <ReplyBox
            allowInternal
            internalOnly={t.status === "CLOSED" || t.status === "CANCELLED"}
            placeholder="Write to the raiser…"
            send={async (body, internal) => {
              const res = await replyToTicket({ id: t.id, body, internal });
              await refresh();
              done(res);
              return [...res.data.messages].reverse().find(m => m.authorId === myId && !m.byRaiser)?.id;
            }}
            upload={async (messageId, file) => {
              await uploadToReply({ id: t.id, file, messageId });
              await refresh();
            }}
          />
        </div>

        <div className="hd-aside">
          <Card title="Properties">
            <div className="stack-sm">
              <Field label="Status">
                <div className="stack-sm">
                  <span>
                    <TicketStatusBadge status={t.status} />
                  </span>
                  {t.nextStatuses.length > 0 && (
                    <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
                      {t.nextStatuses.map(s => {
                        const b = MOVE_BUTTONS[s];
                        const Icon = b?.icon ?? PlayCircle;
                        return (
                          <Button
                            key={s}
                            size="sm"
                            variant={s === "RESOLVED" ? "primary" : "default"}
                            icon={<Icon />}
                            onClick={() => setMove(s)}
                          >
                            {t.status === "RESOLVED" && s === "IN_PROGRESS"
                              ? "Take back up"
                              : (b?.label ?? STATUS_LABELS[s])}
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Field>
              <Select
                label="Assignee"
                placeholder="Unassigned"
                options={handlerOptions}
                value={t.assigneeId ?? ""}
                disabled={!active || assign.isPending}
                searchable={handlerOptions.length > 8}
                hint={
                  !active
                    ? "Only open tickets can be assigned"
                    : outsiders
                      ? t.handlers.length
                        ? "A handler of this category, or any employee"
                        : "This category has no handlers yet; you can assign any employee"
                      : t.handlers.length
                        ? "A handler of this category"
                        : "This category has no handlers yet"
                }
                onChange={e =>
                  assign.mutate(
                    { id: t.id, assigneeId: e.target.value || null },
                    { onSuccess: done, onError: err => toast.error(err) }
                  )
                }
              />
              {active && iCanTake && t.assigneeId !== myId && (
                <Button
                  size="sm"
                  icon={<UserCheck />}
                  loading={assign.isPending}
                  onClick={() =>
                    assign.mutate(
                      { id: t.id, assigneeId: myId! },
                      { onSuccess: done, onError: err => toast.error(err) }
                    )
                  }
                >
                  Assign to me
                </Button>
              )}
              <Select
                label="Priority"
                required
                options={TICKET_PRIORITIES.map(p => ({ value: p.value, label: p.label }))}
                value={t.priority}
                disabled={!active || update.isPending}
                onChange={e =>
                  update.mutate(
                    { id: t.id, priority: e.target.value as TicketPriority },
                    { onSuccess: done, onError: err => toast.error(err) }
                  )
                }
              />
              <Select
                label="Type"
                required
                options={TICKET_TYPES.map(o => ({ value: o.value, label: o.label }))}
                value={t.type}
                disabled={!active || update.isPending}
                onChange={e =>
                  update.mutate(
                    { id: t.id, type: e.target.value as TicketType },
                    { onSuccess: done, onError: err => toast.error(err) }
                  )
                }
              />
              <Field label="Category" hint={!active ? undefined : "Transfer if another team should handle it"}>
                <div className="row-between" style={{ flexWrap: "nowrap", gap: 8 }}>
                  <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {t.category?.name}
                  </span>
                  {active && (
                    <Button size="sm" variant="ghost" icon={<ArrowRightLeft />} onClick={() => setTransferring(true)}>
                      Transfer
                    </Button>
                  )}
                </div>
              </Field>
            </div>
          </Card>

          <Card title="Raised by">
            {t.isAnonymous ? (
              <p className="small muted">
                Anonymous. The raiser chose not to be named; nobody handling the ticket can see who it is. Replies still
                reach them.
              </p>
            ) : (
              <DescriptionList
                columns={1}
                items={[
                  { label: "Name", value: personName(t.raiser) },
                  { label: "Role", value: roleLabel(t.raiser?.role) },
                  { label: "Group", value: t.raiserGroup ? groupLabel(t.raiserGroup) : "", hidden: !t.raiserGroup },
                  { label: "About student", value: studentLabel(t.student), hidden: !t.student }
                ]}
              />
            )}
          </Card>

          {/* SLA disabled (D-89): this card showed the first-reply and resolution due times */}
          <Card title="Dates">
            <DescriptionList
              columns={1}
              items={[
                { label: "Raised", value: formatDateTime(t.createdAt) },
                { label: "Resolved", value: formatDateTime(t.resolvedAt), hidden: !t.resolvedAt },
                { label: "Closed", value: formatDateTime(t.closedAt), hidden: !t.closedAt },
                {
                  label: "Raiser's rating",
                  value: t.rating ? (
                    <span className="stack-sm">
                      <Stars value={t.rating} />
                      {t.ratingComment && <span className="small">{t.ratingComment}</span>}
                    </span>
                  ) : (
                    ""
                  ),
                  hidden: !t.rating
                }
              ]}
            />
          </Card>

          <Card title="Timeline">
            <TicketTimeline events={t.timeline} raiserName={raiserName} />
          </Card>
        </div>
      </div>

      <StatusDialog key={move ?? "none"} ticket={t} status={move} onClose={() => setMove(null)} />
      <TransferDialog
        key={transferring ? "open" : "closed"}
        ticket={t}
        open={transferring}
        onClose={() => setTransferring(false)}
        onMoved={moved => {
          /* Moved out of the categories one handles: back to the queue */
          if (!can("helpdesk.tickets.manage") && !moved.handlers.some(h => h.id === myId) && moved.assigneeId !== myId)
            navigate("/helpdesk/queue");
        }}
      />
    </Page>
  );
}
