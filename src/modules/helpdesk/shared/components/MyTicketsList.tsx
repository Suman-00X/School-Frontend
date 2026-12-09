import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { LifeBuoy } from "lucide-react";
import { useApiList, useDebounce, useListParams } from "@/common/hooks";
import { Badge, Card, DataTable, EmptyState, SearchInput, Tabs, type Column } from "@/common/ui";
import { formatDate, relativeTime } from "@/common/utils/format";
import { personName, studentLabel, typeLabel, type RaiserApi, type RaiserTicket } from "../api/helpdesk";
import { keepFollowUpCode } from "../api/followUp";
import { AddFollowUpCode } from "./FollowUpCode";
import { Stars, TicketStatusBadge } from "./TicketBadges";
import "./helpdesk.css";

const TABS = [
  { id: "", label: "All" },
  { id: "OPEN", label: "Open" },
  { id: "IN_PROGRESS", label: "In progress" },
  { id: "ON_HOLD", label: "Waiting for you" },
  { id: "RESOLVED", label: "Resolved" },
  { id: "CLOSED", label: "Closed" }
];

/* HD-01 / PO-16 list: the tickets the person raised, newest first, by status, with a search.
   showStudent: the "About" column (parents). */
export function MyTicketsList({
  rapi,
  onOpen,
  showStudent,
  emptyAction
}: {
  rapi: RaiserApi;
  onOpen: (ticket: RaiserTicket) => void;
  showStudent?: boolean;
  emptyAction?: ReactNode;
}) {
  const { params, setParams, setPage } = useListParams({ status: "", q: "" });
  const list = useApiList<RaiserTicket>(rapi.ticketsPath, {
    status: params.status || undefined,
    q: params.q || undefined,
    page: params.page,
    limit: params.limit
  });
  const filtered = !!params.status || !!params.q;
  /* An anonymous ticket raised before follow-up codes gets one in the list: keep it (AUD-141) */
  useEffect(() => {
    for (const row of list.rows ?? []) if (row.reporterToken) keepFollowUpCode(row.id, row.reporterToken);
  }, [list.rows]);
  const [search, setSearch] = useState(params.q);
  const debounced = useDebounce(search.trim());
  /* The typed text goes to the URL after a pause; a URL change (back, a link) does not push it back */
  const pushSearch = useEffectEvent((next: string) => {
    if (next !== params.q) setParams({ q: next });
  });
  useEffect(() => pushSearch(debounced), [debounced]);

  const columns: Column<RaiserTicket>[] = [
    { key: "number", header: "Ticket", width: 96, render: t => <span className="mono nowrap">{t.ticketNumber}</span> },
    {
      key: "subject",
      primary: true,
      header: "Subject",
      render: t => (
        <span className="hd-subject-cell">
          <strong title={t.subject}>{t.subject}</strong>
          <span className="small muted">
            {typeLabel(t.type)} · {t.category?.name}
          </span>
        </span>
      )
    },
    ...(showStudent
      ? [
          {
            key: "about",
            header: "About",
            render: (t: RaiserTicket) => (
              <span className="nowrap">{studentLabel(t.student) || <span className="muted">—</span>}</span>
            )
          }
        ]
      : []),
    {
      key: "status",
      header: "Status",
      render: t => (
        <span className="row nowrap" style={{ gap: 6 }}>
          <TicketStatusBadge status={t.status} />
          {t.isAnonymous && <Badge>Anonymous</Badge>}
        </span>
      )
    },
    {
      key: "with",
      header: "With",
      render: t => (
        <span className="nowrap">{personName(t.assignee) || <span className="muted">Not picked up yet</span>}</span>
      )
    },
    {
      key: "updated",
      header: "Last update",
      render: t => (
        <span className="nowrap" title={formatDate(t.lastActivityAt)}>
          {relativeTime(t.lastActivityAt)}
        </span>
      )
    },
    {
      key: "rating",
      header: "Your rating",
      render: t =>
        t.rating ? (
          <Stars value={t.rating} />
        ) : t.canRate ? (
          <Badge tone="info">Rate it</Badge>
        ) : (
          <span className="muted">—</span>
        )
    }
  ];

  return (
    <Card flush>
      <div className="row-between" style={{ padding: "0 14px", flexWrap: "nowrap", gap: 12 }}>
        <Tabs tabs={TABS} value={params.status} onChange={id => setParams({ status: id })} />
        <div className="row" style={{ gap: 8, flexWrap: "nowrap", flexShrink: 0 }}>
          <AddFollowUpCode rapi={rapi} />
          <div style={{ width: 260 }}>
            <SearchInput
              placeholder="Number or subject"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search your tickets"
            />
          </div>
        </div>
      </div>
      <DataTable
        rows={list.rows}
        rowKey={t => t.id}
        loading={list.isLoading}
        error={list.error}
        onRetry={() => void list.refetch()}
        meta={list.meta}
        onPageChange={setPage}
        onRowClick={onOpen}
        columns={columns}
        empty={
          filtered ? (
            <EmptyState icon={<LifeBuoy />} title="No tickets match" />
          ) : (
            <EmptyState
              icon={<LifeBuoy />}
              title="No tickets yet"
              message="Ask a question, make a request or raise a complaint: the right people at school answer it here."
              actions={emptyAction}
            />
          )
        }
      />
    </Card>
  );
}
