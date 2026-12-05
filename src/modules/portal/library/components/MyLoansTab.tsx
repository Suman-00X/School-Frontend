import { BookOpen, RefreshCw } from "lucide-react";
import { useApiMutation, useSchoolCurrency } from "@/common/hooks";
import { Badge, Button, DataTable, EmptyState, useToast, type Column } from "@/common/ui";
import { formatDate, formatMoney } from "@/common/utils/format";
import { LOAN_STATUS_LABELS, MY_FINES_PATH, MY_LOANS_PATH, renewLoan, type Loan } from "../api/library";
import { useOwnList } from "../hooks/useOwnList";

/* PO-07 · Library · Loans: on loan, overdue or the history, with renewing */
export function MyLoansTab({
  view,
  who,
  forFamily,
  page,
  onPage,
  canRenew
}: {
  view: string;
  who: string;
  forFamily: boolean;
  page: number;
  onPage: (p: number) => void;
  canRenew: boolean;
}) {
  const currency = useSchoolCurrency();
  const toast = useToast();
  const query = view === "out" ? { status: "ISSUED" } : view === "overdue" ? { overdue: true } : {};
  const list = useOwnList<Loan>(MY_LOANS_PATH, query, who, page);
  const renew = useApiMutation(renewLoan, { invalidate: [MY_LOANS_PATH, MY_FINES_PATH] });
  /* The library's other rules (someone waiting, fines, other overdue books) are checked on the
     server, which says why in the error */
  const renewable = (l: Loan) => l.status === "ISSUED" && !l.isOverdue && l.renewalCount < l.maxRenewals;

  const columns: Column<Loan>[] = [
    {
      key: "title",
      header: "Book",
      render: l => (
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 550 }}>{l.book.title}</div>
          <div className="small muted">{l.book.authors.join(", ")}</div>
        </div>
      )
    },
    ...(forFamily && !who ? [{ key: "borrower", header: "For", render: (l: Loan) => l.borrower.name }] : []),
    { key: "copy", header: "Copy", render: l => <span className="mono">{l.copy?.accessionNumber ?? "—"}</span> },
    { key: "issuedOn", header: "Issued", render: l => <span className="nowrap">{formatDate(l.issuedOn)}</span> },
    {
      key: "dueDate",
      header: "Due",
      render: l =>
        l.status === "ISSUED" ? (
          <div className="nowrap">
            <span className={l.isOverdue ? "po-danger" : undefined}>{formatDate(l.dueDate)}</span>
            {l.isOverdue && (
              <div className="small po-danger">
                {l.daysOverdue === 1 ? "1 day overdue" : `${l.daysOverdue} days overdue`}
              </div>
            )}
          </div>
        ) : (
          <span className="muted nowrap">{formatDate(l.dueDate)}</span>
        )
    },
    {
      key: "returnedOn",
      header: "Returned",
      render: l =>
        l.returnedOn ? (
          <span className="nowrap">{formatDate(l.returnedOn)}</span>
        ) : l.status === "LOST" ? (
          <Badge tone="danger">{LOAN_STATUS_LABELS.LOST}</Badge>
        ) : (
          <span className="muted">—</span>
        )
    },
    {
      key: "fine",
      header: "Fine",
      align: "right",
      render: l =>
        l.fineOutstanding > 0 ? (
          <div className="po-num">
            {formatMoney(l.fineOutstanding, currency)}
            {!l.fineIsFinal && <div className="small muted">still growing</div>}
          </div>
        ) : (
          <span className="muted">—</span>
        )
    },
    ...(canRenew && view !== "all"
      ? [
          {
            key: "actions",
            header: "",
            align: "right" as const,
            width: 100,
            render: (l: Loan) =>
              renewable(l) ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<RefreshCw />}
                  title={`Renewed ${l.renewalCount} of ${l.maxRenewals} times`}
                  loading={renew.isPending && renew.variables === l.id}
                  onClick={() =>
                    renew.mutate(l.id, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) })
                  }
                >
                  Renew
                </Button>
              ) : l.status === "ISSUED" && !l.isOverdue ? (
                <span className="small muted" title="Return it at the library desk">
                  No renewals left
                </span>
              ) : null
          }
        ]
      : [])
  ];

  return (
    <DataTable
      rows={list.rows}
      rowKey={l => l.id}
      loading={list.isLoading}
      error={list.error}
      onRetry={() => void list.refetch()}
      columns={columns}
      meta={list.meta}
      onPageChange={onPage}
      empty={
        <EmptyState
          icon={<BookOpen />}
          title={view === "overdue" ? "Nothing overdue" : view === "out" ? "No books on loan" : "No loans yet"}
          message={view === "all" ? "Books borrowed from the library show here." : undefined}
        />
      }
    />
  );
}
