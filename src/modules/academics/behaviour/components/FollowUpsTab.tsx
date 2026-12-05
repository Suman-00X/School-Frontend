import { useState } from "react";
import { Link } from "react-router-dom";
import { ListChecks } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiList, useListParams } from "@/common/hooks";
import { Badge, Card, DataTable, EmptyState, PageIntro, Select, type Column } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import {
  FOLLOW_UPS_PATH,
  FOLLOW_UP_STATUSES,
  FOLLOW_UP_STATUS_OF,
  KIND_OF,
  SEVERITY_OF,
  personName,
  type FollowUp
} from "../api/behaviour";
import { RemarkDrawer } from "./RemarkDrawer";

const WHOSE = [
  { value: "mine", label: "Assigned to me" },
  { value: "all", label: "Everyone's" }
];

const WHEN = [{ value: "true", label: "Overdue only" }];

/* A filter's default can't be "" (an empty value falls back to the default), hence ANY */
const STATUS_FILTER = [
  ...FOLLOW_UP_STATUSES.map(s => ({ value: s.value as string, label: s.label })),
  { value: "ANY", label: "Any status" }
];

/* AC-18 › Follow-ups: the year's follow-up actions, open and overdue first. Teachers start with
   their own (assigned to them); management with everyone's. Opening one opens its entry. */
export function FollowUpsTab() {
  const { can } = useAuth();
  const manager = can("academics.behaviourCategories.manage");
  const { params, setParam, setPage } = useListParams({ whose: manager ? "all" : "mine", status: "OPEN", overdue: "" });
  const list = useApiList<FollowUp>(FOLLOW_UPS_PATH, {
    mine: params.whose === "mine" ? "true" : undefined,
    status: params.status === "ANY" ? undefined : params.status,
    overdue: params.overdue || undefined,
    page: params.page,
    limit: params.limit
  });
  const [openId, setOpenId] = useState<string | null>(null);

  const columns: Column<FollowUp>[] = [
    {
      key: "due",
      header: "Due",
      width: 120,
      render: f => (
        <div className="nowrap">
          {f.dueDate ? formatDate(f.dueDate) : <span className="muted">No date</span>}
          {f.overdue && (
            <div>
              <Badge tone="danger">Overdue</Badge>
            </div>
          )}
        </div>
      )
    },
    { key: "action", header: "Action", render: f => <strong className="nowrap">{f.actionType}</strong> },
    {
      key: "student",
      header: "Student",
      render: f =>
        f.student ? (
          <div style={{ minWidth: 140 }}>
            <Link to={`/users/students/${f.studentId}?tab=behaviour`} onClick={e => e.stopPropagation()}>
              {f.student.user.firstName} {f.student.user.lastName}
            </Link>
            <div className="small muted">{f.student.admissionNumber}</div>
          </div>
        ) : (
          "—"
        )
    },
    {
      key: "about",
      header: "Entry",
      render: f =>
        f.remark ? (
          <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
            <Badge tone={KIND_OF[f.remark.kind].tone}>{KIND_OF[f.remark.kind].label}</Badge>
            {f.remark.severity && (
              <Badge tone={SEVERITY_OF[f.remark.severity].tone}>{SEVERITY_OF[f.remark.severity].label}</Badge>
            )}
            <span className="nowrap small">
              {f.remark.category?.label} · {formatDate(f.remark.occurredOn)}
            </span>
          </div>
        ) : (
          "—"
        )
    },
    { key: "assignee", header: "Assigned to", render: f => <span className="nowrap">{personName(f.assignee)}</span> },
    {
      key: "status",
      header: "Status",
      render: f => <Badge tone={FOLLOW_UP_STATUS_OF[f.status].tone}>{FOLLOW_UP_STATUS_OF[f.status].label}</Badge>
    },
    {
      key: "shared",
      header: "Family",
      render: f =>
        f.sharedWithFamily ? <Badge tone="info">Shared</Badge> : <span className="small muted">Staff only</span>
    }
  ];

  return (
    <>
      <PageIntro>
        Follow-up actions on behaviour entries: open and overdue first. Open one to mark it done, add the outcome or
        read the entry.
      </PageIntro>
      <Card flush>
        <div className="filter-bar">
          <Select
            label="Whose"
            className="select-sm"
            required
            value={params.whose}
            onChange={e => setParam("whose", e.target.value)}
            options={WHOSE}
          />
          <Select
            label="Status"
            className="select-sm"
            required
            value={params.status}
            onChange={e => setParam("status", e.target.value)}
            options={STATUS_FILTER}
          />
          <Select
            label="Due"
            className="select-sm"
            value={params.overdue}
            onChange={e => setParam("overdue", e.target.value)}
            options={WHEN}
            placeholder="Any due date"
          />
        </div>
        <DataTable
          rows={list.rows}
          rowKey={f => f.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          onRowClick={f => setOpenId(f.remarkId)}
          columns={columns}
          empty={
            <EmptyState
              icon={<ListChecks />}
              title={params.status === "OPEN" ? "Nothing to follow up" : "No follow-ups match"}
              message="Add a follow-up from a behaviour entry: a parent call, a meeting, counselling or a detention."
            />
          }
        />
      </Card>
      <RemarkDrawer open={!!openId} remark={null} remarkId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
