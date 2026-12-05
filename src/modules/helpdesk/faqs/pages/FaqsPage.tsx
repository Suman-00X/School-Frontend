import { useEffect, useEffectEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiList, useApiMutation, useDebounce, useListParams } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Page,
  PageIntro,
  SearchInput,
  Select,
  Tabs,
  useConfirm,
  useTabParam,
  useToast,
  type Column
} from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import { EMPLOYEE_BASE, groupLabel, personName, raiserApi } from "../../shared/api/helpdesk";
import { FaqBrowser } from "../../shared/components/FaqViews";
import "../../shared/components/helpdesk.css";
import { FAQS_PATH, FAQ_INVALIDATE, removeFaq, type ManagedFaq } from "../api/faqs";
import { FaqDrawer } from "../components/FaqDrawer";

const rapi = raiserApi(EMPLOYEE_BASE);

const STATUS_OPTIONS = [
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft", description: "Seen by helpdesk managers and admins only" }
];

/* HD-08 · FAQs (a typical helpdesk knowledge base): the published FAQs for the signed-in employee, by
   category, with a search and "Was this helpful?". Helpdesk managers and admins also get
   Manage: every FAQ, drafts included, to write, publish and remove. */
export default function FaqsPage() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const canManage = can("helpdesk.faqs.manage");
  const tabs = [
    { id: "read", label: "FAQs" },
    { id: "manage", label: "Manage", hidden: !canManage }
  ];
  const [tab, setTab] = useTabParam(tabs);

  return (
    <Page>
      <PageIntro
        actions={
          tab === "read" && (
            <Button variant="primary" icon={<Plus />} onClick={() => navigate("/helpdesk/my-tickets?raise=1")}>
              Raise ticket
            </Button>
          )
        }
      >
        {tab === "read"
          ? "Answers to common questions. Can't find yours? Raise a ticket."
          : "Write the FAQs people read before raising a ticket."}
      </PageIntro>
      {canManage && <Tabs tabs={tabs} value={tab} onChange={setTab} />}
      {tab === "manage" ? <ManageFaqs /> : <FaqBrowser rapi={rapi} />}
    </Page>
  );
}

/* Manage: every FAQ with its status, audience and votes */
function ManageFaqs() {
  const toast = useToast();
  const confirm = useConfirm();
  const { params, setParams, setPage } = useListParams({ status: "", q: "" });
  const list = useApiList<ManagedFaq>(FAQS_PATH, {
    status: params.status || undefined,
    q: params.q || undefined,
    page: params.page,
    limit: params.limit
  });
  const remove = useApiMutation(removeFaq, { invalidate: FAQ_INVALIDATE });
  const [drawer, setDrawer] = useState<{ faq: ManagedFaq | null } | null>(null);
  const [search, setSearch] = useState(params.q);
  const debounced = useDebounce(search.trim());
  /* The typed text goes to the URL after a pause; a URL change (back, a link) does not push it back */
  const pushSearch = useEffectEvent((next: string) => {
    if (next !== params.q) setParams({ q: next });
  });
  useEffect(() => pushSearch(debounced), [debounced]);

  const askRemove = async (f: ManagedFaq) => {
    const ok = await confirm({
      title: "Remove this FAQ?",
      message: `"${f.question}" is removed for everyone, with its votes.`,
      confirmLabel: "Remove"
    });
    if (ok) remove.mutate(f.id, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };

  const columns: Column<ManagedFaq>[] = [
    {
      key: "question",
      header: "Question",
      render: f => (
        <span className="hd-subject-cell">
          <strong title={f.question}>{f.question}</strong>
          <span className="small muted">{f.category?.name ?? "General"}</span>
        </span>
      )
    },
    {
      key: "audience",
      header: "Who reads it",
      render: f => <span className="small">{f.audience.map(groupLabel).join(", ")}</span>
    },
    {
      key: "status",
      header: "Status",
      render: f =>
        f.isPublished ? (
          <Badge tone="success" dot>
            Published
          </Badge>
        ) : (
          <Badge dot>Draft</Badge>
        )
    },
    {
      key: "votes",
      header: "Helpful",
      render: f => (
        <span className="nowrap small" title={`${f.votes.helpful} yes, ${f.votes.notHelpful} no`}>
          {f.votes.helpful} yes · {f.votes.notHelpful} no
        </span>
      )
    },
    { key: "order", header: "Order", align: "right", render: f => f.sortOrder },
    {
      key: "updated",
      header: "Updated",
      render: f => (
        <span className="small nowrap">
          {formatDateTime(f.updatedAt)}
          {f.updater && <span className="muted"> · {personName(f.updater)}</span>}
        </span>
      )
    },
    {
      key: "actions",
      header: "",
      align: "right",
      width: 84,
      render: f => (
        <div className="row-actions" onClick={e => e.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            icon={<Pencil />}
            onClick={() => setDrawer({ faq: f })}
            aria-label="Edit FAQ"
            title="Edit"
          />
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 />}
            onClick={() => void askRemove(f)}
            aria-label="Remove FAQ"
            title="Remove"
          />
        </div>
      )
    }
  ];

  const newButton = (
    <Button variant="primary" icon={<Plus />} onClick={() => setDrawer({ faq: null })}>
      New FAQ
    </Button>
  );

  return (
    <>
      <Card flush>
        <div className="filter-bar">
          <Select
            className="select-sm"
            label="Status"
            placeholder="Any status"
            value={params.status}
            options={STATUS_OPTIONS}
            onChange={e => setParams({ status: e.target.value })}
          />
          <div className="field" style={{ minWidth: 240 }}>
            <span className="field-label">Search</span>
            <SearchInput
              placeholder="Words of the question or answer"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search FAQs"
            />
          </div>
          <div style={{ marginLeft: "auto", alignSelf: "end" }}>{newButton}</div>
        </div>
        <DataTable
          rows={list.rows}
          rowKey={f => f.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          onRowClick={f => setDrawer({ faq: f })}
          columns={columns}
          empty={
            params.status || params.q ? (
              <EmptyState icon={<BookOpen />} title="No FAQs match these filters" />
            ) : (
              <EmptyState
                icon={<BookOpen />}
                title="No FAQs yet"
                message="Answer the questions people ask most, so they find the answer before raising a ticket."
                actions={newButton}
              />
            )
          }
        />
      </Card>
      <FaqDrawer open={!!drawer} faq={drawer?.faq ?? null} onClose={() => setDrawer(null)} />
    </>
  );
}
