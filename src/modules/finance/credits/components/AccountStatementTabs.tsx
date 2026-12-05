import { useState } from "react";
import { Card, DataTable, EmptyState } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { useMoney } from "@/common/hooks";
import { Amount, InvoiceStatus, PaymentStatus, RefundStatus } from "../../shared/components/FinanceStatus";
import { INVOICE_KIND_LABELS } from "../../shared/utils/statusLabels";
import { methodLabel } from "../../shared/api/records";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import type { Statement } from "../../invoices/api/invoices";
import { PaymentDrawer } from "../../payments/components/PaymentDrawer";
import { RefundDrawer } from "../../payments/components/RefundDrawer";

/* Student account: the statement's invoices, payments, refunds and payments from before the move */

export function InvoicesTab({ statement: s, yearName }: { statement: Statement; yearName: string }) {
  const money = useMoney();
  return (
    <Card flush>
      <DataTable
        rows={s.invoices}
        rowKey={i => i.id}
        rowHref={i => OPS_PATHS.invoice(i.id)}
        columns={[
          {
            key: "invoiceNumber",
            header: "Invoice",
            render: i => <span className="mono nowrap">{i.invoiceNumber}</span>
          },
          {
            key: "installment",
            header: "Installment",
            render: i => i.installment?.name ?? (i.kind && i.kind !== "STRUCTURE" ? INVOICE_KIND_LABELS[i.kind] : "—")
          },
          { key: "dueDate", header: "Due", render: i => <span className="nowrap">{formatDate(i.dueDate)}</span> },
          { key: "total", header: "Total", align: "right", render: i => <Amount value={i.total} format={money} /> },
          {
            key: "amountPaid",
            header: "Paid",
            align: "right",
            render: i => <Amount value={i.amountPaid} format={money} dashZero />
          },
          {
            key: "balance",
            header: "Balance",
            align: "right",
            render: i => <Amount value={i.status === "CANCELLED" ? null : i.balance} format={money} dashZero />
          },
          { key: "status", header: "Status", render: i => <InvoiceStatus status={i.status} overdue={i.isOverdue} /> }
        ]}
        empty={<EmptyState title={`No invoices in ${yearName}.`} />}
      />
    </Card>
  );
}

export function PaymentsTab({ statement: s }: { statement: Statement }) {
  const money = useMoney();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Card flush>
      <DataTable
        rows={s.payments}
        rowKey={p => p.id}
        onRowClick={p => setOpen(p.id)}
        columns={[
          {
            key: "receiptNumber",
            header: "Receipt",
            render: p => <span className="mono nowrap">{p.receiptNumber ?? "—"}</span>
          },
          {
            key: "paidAt",
            header: "Date",
            render: p => <span className="nowrap">{formatDate(p.paidAt ?? p.createdAt)}</span>
          },
          { key: "method", header: "Method", render: p => methodLabel(p.method) },
          { key: "amount", header: "Amount", align: "right", render: p => <Amount value={p.amount} format={money} /> },
          {
            key: "excessAmount",
            header: "Kept as credit",
            align: "right",
            render: p => <Amount value={p.excessAmount} format={money} dashZero />
          },
          { key: "status", header: "Status", render: p => <PaymentStatus status={p.status} /> }
        ]}
        empty={<EmptyState title="No payments this year." />}
      />
      <PaymentDrawer paymentId={open} onClose={() => setOpen(null)} />
    </Card>
  );
}

/* Payments made before the school moved in: for reference, not part of any total (AUD-031) */
export function PastPaymentsTab({ statement: s }: { statement: Statement }) {
  const money = useMoney();
  return (
    <Card
      flush
      title="Paid before the school moved in"
      subtitle="From the old system, for reference: what was still owed came in as an opening balance"
    >
      <DataTable
        rows={s.pastPayments ?? []}
        rowKey={p => p.id}
        columns={[
          { key: "paidOn", header: "Paid on", render: p => <span className="nowrap">{formatDate(p.paidOn)}</span> },
          {
            key: "receiptNumber",
            header: "Old receipt",
            render: p =>
              p.receiptNumber ? <span className="mono">{p.receiptNumber}</span> : <span className="muted">—</span>
          },
          { key: "method", header: "Method", render: p => p.method ?? <span className="muted">—</span> },
          { key: "description", header: "For", render: p => p.description ?? <span className="muted">—</span> },
          { key: "amount", header: "Amount", align: "right", render: p => <Amount value={p.amount} format={money} /> }
        ]}
        empty={<EmptyState title="No payments were brought in." />}
      />
    </Card>
  );
}

export function RefundsTab({ statement: s }: { statement: Statement }) {
  const money = useMoney();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Card flush>
      <DataTable
        rows={s.refunds}
        rowKey={r => r.id}
        onRowClick={r => setOpen(r.id)}
        columns={[
          {
            key: "refundNumber",
            header: "Refund",
            render: r =>
              r.refundNumber ? (
                <span className="mono nowrap">{r.refundNumber}</span>
              ) : (
                <span className="muted">Request</span>
              )
          },
          {
            key: "createdAt",
            header: "Requested on",
            render: r => <span className="nowrap">{formatDate(r.createdAt)}</span>
          },
          { key: "from", header: "From", render: r => (r.paymentId ? "A payment" : "Credit") },
          { key: "method", header: "Method", render: r => methodLabel(r.method) },
          { key: "amount", header: "Amount", align: "right", render: r => <Amount value={r.amount} format={money} /> },
          { key: "status", header: "Status", render: r => <RefundStatus status={r.status} /> }
        ]}
        empty={<EmptyState title="No refunds this year." />}
      />
      <RefundDrawer refundId={open} onClose={() => setOpen(null)} />
    </Card>
  );
}
