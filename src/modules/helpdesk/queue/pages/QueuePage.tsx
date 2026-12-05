import { useEffect, useEffectEvent, useState } from "react";
import { Inbox, UserX } from "lucide-react";
import { useApiGet, useApiList, useDebounce, useListParams } from "@/common/hooks";
import { Card, DataTable, EmptyState, Page, PageIntro, SearchInput, Select, Tabs, type Column } from "@/common/ui";
import { formatDateTime, relativeTime } from "@/common/utils/format";
import { CATEGORIES_PATH, type HelpdeskCategory } from "../../categories/api/categories";
import { STATUS_OPTIONS, TICKET_PRIORITIES, TICKET_TYPES, personName, typeLabel } from "../../shared/api/helpdesk";
import { PriorityBadge, TicketStatusBadge } from "../../shared/components/TicketBadges";
import "../../shared/components/helpdesk.css";
import { RaiserCell } from "../components/TicketCells";
import { QUEUE_PATH, type QueueMeta, type QueueView, type StaffTicket } from "../api/queue";

/* HD-03 · Queue: the tickets the signed-in employee works (the categories they handle, and
   tickets assigned to them; every ticket for helpdesk managers and admins), in helpdesk-style views
   with counts, filters and a search. A row opens the ticket (HD-04). */
export default function QueuePage() {
  const { params, setParams, setPage } = useListParams({
    view: "OPEN",
    categoryId: "",
    type: "",
    priority: "",
    status: "",
    q: ""
  });
  const list = useApiList<StaffTicket>(QUEUE_PATH, {
    view: params.view,
    categoryId: params.categoryId || undefined,
    type: params.type || undefined,
    priority: params.priority || undefined,
    status: params.status || undefined,
    q: params.q || undefined,
    page: params.page,
    limit: params.limit
  });
  const categories = useApiGet<HelpdeskCategory[]>(CATEGORIES_PATH);
  const meta = list.meta as QueueMeta | undefined;
  const scope = meta?.scope;
  const counts = meta?.counts;
  const [search, setSearch] = useState(params.q);
  const debounced = useDebounce(search.trim());
  /* The typed text goes to the URL after a pause; a URL change (back, a link) does not push it back */
  const pushSearch = useEffectEvent((next: string) => {
    if (next !== params.q) setParams({ q: next });
  });
  useEffect(() => pushSearch(debounced), [debounced]);

  /* Handlers filter by the categories they handle; managers by any */
  const categoryOptions = (categories.data ?? [])
    .filter(c => !scope || scope.manager || scope.categoryIds.includes(c.id))
    .map(c => ({ value: c.id, label: c.name + (c.isEnabled ? "" : " (disabled)") }));

  const tabs: { id: QueueView; label: string; count?: number }[] = [
    { id: "MINE", label: "Assigned to me", count: counts?.mine },
    { id: "UNASSIGNED", label: "Unassigned", count: counts?.unassigned },
    { id: "OPEN", label: "All open", count: counts?.open },
    /* SLA disabled (D-89): an "Overdue" view */
    { id: "CLOSED", label: "Resolved & closed" },
    { id: "ALL", label: "All" }
  ];

  const handlesNothing = !!scope && !scope.manager && scope.categoryIds.length === 0;
  const filtered = !!(params.categoryId || params.type || params.priority || params.status || params.q);

  const columns: Column<StaffTicket>[] = [
    { key: "number", header: "Ticket", width: 96, render: t => <span className="mono nowrap">{t.ticketNumber}</span> },
    {
      key: "subject",
      primary: true,
      header: "Subject",
      render: t => (
        <span className="hd-subject-cell">
          <strong title={t.subject}>{t.subject}</strong>
          <span className="small muted">
            {t.category?.name} · {typeLabel(t.type)}
          </span>
        </span>
      )
    },
    { key: "raiser", header: "Raised by", render: t => <RaiserCell t={t} /> },
    { key: "priority", header: "Priority", render: t => <PriorityBadge priority={t.priority} /> },
    { key: "status", header: "Status", render: t => <TicketStatusBadge status={t.status} /> },
    {
      key: "assignee",
      header: "Assignee",
      render: t =>
        t.assignee ? (
          <span className="nowrap">{personName(t.assignee)}</span>
        ) : (
          <span className="row nowrap muted" style={{ gap: 4 }}>
            <UserX size={14} /> Unassigned
          </span>
        )
    },
    {
      key: "raised",
      header: "Raised",
      render: t => (
        <span className="nowrap" title={formatDateTime(t.createdAt)}>
          {relativeTime(t.createdAt)}
        </span>
      )
    }
  ];

  return (
    <Page>
      <PageIntro>
        {scope?.manager
          ? "Every ticket in the school. Raisers who chose to stay anonymous are never shown."
          : "Tickets of the categories you handle, and tickets assigned to you."}
      </PageIntro>
      <Card flush>
        <div style={{ padding: "0 14px" }}>
          <Tabs tabs={tabs} value={params.view} onChange={id => setParams({ view: id })} />
        </div>
        <div className="filter-bar">
          <Select
            className="select-sm"
            label="Category"
            placeholder="All categories"
            value={params.categoryId}
            options={categoryOptions}
            onChange={e => setParams({ categoryId: e.target.value })}
          />
          <Select
            className="select-sm"
            label="Type"
            placeholder="All types"
            value={params.type}
            options={TICKET_TYPES.map(t => ({ value: t.value, label: t.label }))}
            onChange={e => setParams({ type: e.target.value })}
          />
          <Select
            className="select-sm"
            label="Priority"
            placeholder="Any priority"
            value={params.priority}
            options={TICKET_PRIORITIES.map(p => ({ value: p.value, label: p.label }))}
            onChange={e => setParams({ priority: e.target.value })}
          />
          <Select
            className="select-sm"
            label="Status"
            placeholder="Any status"
            value={params.status}
            options={STATUS_OPTIONS}
            onChange={e => setParams({ status: e.target.value })}
          />
          <div className="field" style={{ minWidth: 220 }}>
            <span className="field-label">Search</span>
            <SearchInput
              placeholder="Number, subject or text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search tickets"
            />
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
          rowHref={t => `/helpdesk/tickets/${t.id}`}
          columns={columns}
          empty={
            handlesNothing ? (
              <EmptyState
                icon={<Inbox />}
                title="You don't handle any helpdesk category yet"
                message="A helpdesk manager or an admin adds handlers to categories in Helpdesk › Categories. Tickets assigned to you also show here."
              />
            ) : filtered ? (
              <EmptyState icon={<Inbox />} title="No tickets match these filters" />
            ) : (
              <EmptyState
                icon={<Inbox />}
                title={params.view === "MINE" ? "Nothing assigned to you" : "No tickets here"}
                message="New tickets of your categories show here as they are raised."
              />
            )
          }
        />
      </Card>
    </Page>
  );
}
