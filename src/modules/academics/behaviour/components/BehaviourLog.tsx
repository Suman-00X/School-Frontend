import type { ReactNode } from "react";
import { CheckCheck, Clock, EyeOff, ListChecks } from "lucide-react";
import type { ListMeta } from "@/common/api";
import { Badge, EmptyState, Kpi, Pagination, SkeletonBlock, roleLabel } from "@/common/ui";
import { formatDate, formatDateTime, fullName } from "@/common/utils/format";
import {
  FOLLOW_UP_STATUS_OF,
  KIND_OF,
  REMARK_KINDS,
  SEVERITY_OF,
  formatPoints,
  type BehaviourRemark,
  type BehaviourSummary,
  type RemarkPerson
} from "../api/behaviour";
import "./behaviour.css";

const personName = (p: RemarkPerson | null) => (p ? fullName(p) : "Someone");

/* The log book: one entry per remark, newest first, coloured by kind, with its severity and
   merit points. Shared by the student profile (staff: staff-only entries and open follow-ups
   are marked) and the portal (student, parents: the follow-ups shared with them);
   `actions` adds per-entry buttons. */
export function BehaviourLog({
  rows,
  loading,
  meta,
  onPageChange,
  empty,
  actions,
  showStudent
}: {
  rows: BehaviourRemark[] | undefined;
  loading?: boolean;
  meta?: ListMeta;
  onPageChange?: (page: number) => void;
  empty: ReactNode;
  actions?: (remark: BehaviourRemark) => ReactNode;
  showStudent?: boolean;
}) {
  if (loading && !rows) return <SkeletonBlock lines={6} />;
  if (!rows?.length) return <>{empty}</>;
  return (
    <div className="stack">
      <ol className="bh-log">
        {rows.map(r => {
          const kind = KIND_OF[r.kind];
          return (
            <li key={r.id} className={`bh-entry bh-${kind.tone}`}>
              <div className="bh-entry-head">
                <div className="row" style={{ gap: 8, minWidth: 0 }}>
                  <Badge tone={kind.tone}>{kind.label}</Badge>
                  {r.severity && <Badge tone={SEVERITY_OF[r.severity].tone}>{SEVERITY_OF[r.severity].label}</Badge>}
                  <span className="bh-category">{r.category?.label ?? "—"}</span>
                  {r.points !== 0 && (
                    <span className={`bh-points ${r.points > 0 ? "is-up" : "is-down"}`} title="Merit points">
                      {formatPoints(r.points)}
                    </span>
                  )}
                  {r.staffOnly && (
                    <span
                      className="row small muted nowrap"
                      style={{ gap: 4 }}
                      title="Hidden from the student and the parents"
                    >
                      <EyeOff size={14} /> Staff only
                    </span>
                  )}
                  <span className="muted small nowrap">{formatDate(r.occurredOn)}</span>
                  {showStudent && r.student && (
                    <span className="small nowrap">
                      · {r.student.user.firstName} {r.student.user.lastName}
                    </span>
                  )}
                </div>
                {actions && (
                  <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                    {actions(r)}
                  </div>
                )}
              </div>
              <p className="bh-remark">{r.remark}</p>
              {r.actionTaken && (
                <p className="bh-action">
                  <span className="muted">Action taken: </span>
                  {r.actionTaken}
                </p>
              )}
              {!!r.followUps?.length && (
                <ul className="bh-followups small">
                  {r.followUps.map(f => (
                    <li key={f.id} className="row" style={{ gap: 6 }}>
                      <ListChecks size={14} />
                      <span>{f.actionType}</span>
                      {f.dueDate && <span className="muted">· by {formatDate(f.dueDate)}</span>}
                      <Badge tone={FOLLOW_UP_STATUS_OF[f.status].tone}>{FOLLOW_UP_STATUS_OF[f.status].label}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <div className="bh-foot small muted">
                <span>
                  By {personName(r.recorder)}
                  {r.recorder?.role ? ` (${roleLabel(r.recorder.role)})` : ""}
                </span>
                {!!r.openFollowUps && (
                  <span className="row" style={{ gap: 4 }}>
                    <ListChecks size={14} /> {r.openFollowUps} open follow-up{r.openFollowUps === 1 ? "" : "s"}
                  </span>
                )}
                {r.staffOnly ? <span>Not shown to the family</span> : <Acknowledgement remark={r} />}
              </div>
            </li>
          );
        })}
      </ol>
      {meta && onPageChange && meta.totalPages > 1 && <Pagination meta={meta} onPageChange={onPageChange} />}
    </div>
  );
}

function Acknowledgement({ remark: r }: { remark: BehaviourRemark }) {
  if (r.acknowledgedAt)
    return (
      <span className="row bh-ack" style={{ gap: 4 }} title={formatDateTime(r.acknowledgedAt)}>
        <CheckCheck size={14} /> Seen by {personName(r.acknowledger)} on {formatDate(r.acknowledgedAt)}
      </span>
    );
  return (
    <span className="row" style={{ gap: 4 }}>
      <Clock size={14} /> Not yet acknowledged by a parent
    </span>
  );
}

/* The year in numbers: one tile per kind, the merit points, and what waits for a parent */
export function BehaviourKpis({ summary, loading }: { summary: BehaviourSummary | undefined; loading?: boolean }) {
  if (loading && !summary) return <SkeletonBlock lines={2} />;
  if (!summary) return null;
  return (
    <div className="kpis">
      {REMARK_KINDS.map(k => (
        <Kpi key={k.value} label={k.label} value={summary.counts[k.value]} />
      ))}
      <Kpi
        label="Merit points"
        value={formatPoints(summary.points.net)}
        hint={`${summary.points.earned} earned · ${summary.points.lost} lost`}
      />
      <Kpi
        label="Awaiting acknowledgement"
        value={summary.unacknowledged}
        hint={summary.lastOn ? `Last entry ${formatDate(summary.lastOn)}` : "No entries this year"}
      />
    </div>
  );
}

export const NoRemarks = ({ message, actions }: { message: string; actions?: ReactNode }) => (
  <EmptyState title="The log book is empty" message={message} actions={actions} />
);
