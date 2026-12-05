/* FI-09 · Payments and receipts: every payment, newest first; a row opens its drawer (/finance/payments/:paymentId).
   ?invoiceId= (from an invoice's page) shows that invoice's payments. */
import { useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Banknote } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useListParams, useMoney } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  PageHeader,
  Select,
  TextInput,
  type Column,
  type Option
} from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { useEmployees } from "@/modules/administration";
import { StudentSelect } from "@/modules/users";
import { Amount, PaymentStatus, StudentCell } from "../../shared/components/FinanceStatus";
import { METHOD_LABELS, PAYMENT_METHODS, methodLabel } from "../../shared/api/records";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import { usePayments, type Payment, type PaymentFilters } from "../api/payments";
import { PaymentDrawer } from "../components/PaymentDrawer";
import { dateRange } from "../utils/dateRange";

const REVIEW = "NEEDS_REVIEW";

const STATUS_OPTIONS = [
  { value: "SUCCEEDED", label: "Received" },
  { value: "PENDING", label: "Waiting", description: "Online payments not confirmed yet" },
  { value: "FAILED", label: "Failed" },
  { value: "VOIDED", label: "Void", description: "Counter payments undone as recorded by mistake" },
  { value: "EXPIRED", label: "Expired", description: "Online orders nobody paid" },
  /* Not a status: online payments the gateway reported differently from their order */
  { value: REVIEW, label: "Needs review", description: "The gateway reported another amount or currency" }
];

const DEFAULTS = { studentId: "", invoiceId: "", receivedBy: "", method: "", status: "", from: "", to: "" };
const SORT = { sort: "" };

/* Who can have received a payment: the staff and teachers the person may list, themselves,
   and whoever received the payments on screen (so the chosen one always has a label) */
function useReceiverOptions(rows: Payment[] | undefined): Option[] {
  const { me } = useAuth();
  const { people } = useEmployees();
  return useMemo(() => {
    const names = new Map<string, string>();
    for (const p of people) names.set(p.id, p.name);
    if (me) names.set(me.account.id, `${me.account.firstName} ${me.account.lastName}`.trim());
    for (const p of rows ?? []) if (p.receivedBy && p.receivedByName) names.set(p.receivedBy, p.receivedByName);
    return [...names].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [people, me, rows]);
}

export default function PaymentsPage() {
  const { paymentId = null } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const money = useMoney();
  const { params, setParam, setParams, setPage } = useListParams({ ...DEFAULTS, ...SORT });
  const { from, to, studentId, invoiceId, receivedBy, method, status, sort, page, limit } = params;
  const list = usePayments({
    studentId,
    invoiceId,
    receivedBy,
    method: method as PaymentFilters["method"],
    ...(status === REVIEW ? { needsReview: "true" } : { status: status as PaymentFilters["status"] }),
    ...dateRange(from, to),
    sort,
    page,
    limit
  });
  const filtered = Object.keys(DEFAULTS).some(k => params[k as keyof typeof DEFAULTS]);
  const receivers = useReceiverOptions(list.rows);
  /* Only from an invoice's page: its number, once its payments are loaded */
  const invoiceNumber = list.rows?.find(p => p.invoiceId === invoiceId)?.invoice?.invoiceNumber;

  /* The drawer keeps the list's filters in the URL */
  const open = (id: string | null) =>
    navigate({ pathname: id ? OPS_PATHS.payment(id) : OPS_PATHS.payments, search: location.search });

  const columns: Column<Payment>[] = [
    {
      key: "receiptNumber",
      sortKey: "receiptNumber",
      header: "Receipt no.",
      render: p => <span className="mono nowrap">{p.receiptNumber ?? "—"}</span>
    },
    {
      key: "paidAt",
      sortKey: "paidAt",
      sortFirst: "desc",
      header: "Date",
      render: p => <span className="nowrap">{formatDate(p.paidAt ?? p.createdAt)}</span>
    },
    { key: "student", sortKey: "student", header: "Student", render: p => <StudentCell student={p.student} /> },
    {
      key: "invoice",
      header: "Invoice",
      render: p => <span className="mono nowrap">{p.invoice?.invoiceNumber ?? "—"}</span>
    },
    {
      key: "amount",
      sortKey: "amount",
      sortFirst: "desc",
      header: "Amount",
      align: "right",
      render: p => <Amount value={p.amount} format={money} />
    },
    /* Who received it sits under the method, and the status chips may wrap, so all eleven
       figures fit a laptop screen without scrolling sideways to Refunded */
    {
      key: "method",
      sortKey: "method",
      header: "Method",
      label: "Method · received by",
      render: p => (
        <div>
          <div className="nowrap">{methodLabel(p.method)}</div>
          {p.receivedByName && <div className="small muted">by {p.receivedByName}</div>}
        </div>
      )
    },
    {
      key: "status",
      header: "Status",
      render: p => (
        <span className="chips">
          <PaymentStatus status={p.status} />
          {p.reviewReason && p.status !== "SUCCEEDED" && <Badge tone="danger">Needs review</Badge>}
        </span>
      )
    },
    {
      key: "excessAmount",
      header: "Credit kept",
      align: "right",
      render: p => <Amount value={p.excessAmount} format={money} dashZero />
    },
    {
      key: "refundedAmount",
      header: "Refunded",
      align: "right",
      render: p => <Amount value={p.refundedAmount} format={money} dashZero />
    }
  ];

  return (
    <>
      <PageHeader
        title="Payments"
        subtitle="Money received at the counter and online. Open one for its receipt and refunds."
      />
      <Card flush>
        <div className="filter-bar">
          {invoiceId && (
            <Select
              label="Invoice"
              className="select-sm"
              value={invoiceId}
              onChange={e => setParam("invoiceId", e.target.value)}
              placeholder="Any invoice"
              options={[{ value: invoiceId, label: invoiceNumber ?? "This invoice" }]}
            />
          )}
          <StudentSelect
            label="Student"
            className="select-sm"
            value={studentId}
            onChange={e => setParam("studentId", e.target.value)}
            placeholder="Any student"
          />
          <Select
            label="Method"
            className="select-sm"
            value={method}
            onChange={e => setParam("method", e.target.value)}
            placeholder="Any method"
            options={PAYMENT_METHODS.map(m => ({ value: m, label: METHOD_LABELS[m] }))}
          />
          <Select
            label="Status"
            className="select-sm"
            value={status}
            onChange={e => setParam("status", e.target.value)}
            placeholder="Any status"
            options={STATUS_OPTIONS}
          />
          <Select
            label="Received by"
            className="select-sm"
            value={receivedBy}
            onChange={e => setParam("receivedBy", e.target.value)}
            placeholder="Anyone"
            searchable
            options={receivers}
          />
          <TextInput
            label="From"
            type="date"
            className="input-sm"
            value={from}
            max={to || undefined}
            onChange={e => setParam("from", e.target.value)}
          />
          <TextInput
            label="To"
            type="date"
            className="input-sm"
            value={to}
            min={from || undefined}
            onChange={e => setParam("to", e.target.value)}
          />
        </div>
        <DataTable
          columns={columns}
          rows={list.rows}
          rowKey={p => p.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          sort={params.sort}
          onSortChange={s => setParam("sort", s)}
          onRowClick={p => open(p.id)}
          empty={
            <EmptyState
              icon={<Banknote />}
              title={filtered ? "No payments match these filters." : "No payments yet"}
              message={filtered ? undefined : "Payments taken at the counter and online appear here."}
              actions={filtered && <Button onClick={() => setParams(DEFAULTS)}>Clear filters</Button>}
            />
          }
        />
      </Card>
      <PaymentDrawer paymentId={paymentId} onClose={() => open(null)} />
    </>
  );
}
