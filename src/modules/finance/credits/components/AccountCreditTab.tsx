import { useState } from "react";
import { PiggyBank, Undo2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useMoney } from "@/common/hooks";
import { Button, Card, DataTable, EmptyState } from "@/common/ui";
import { enumLabel, formatDateTime } from "@/common/utils/format";
import { isOpen, type Statement } from "../../invoices/api/invoices";
import { CREDIT_ENTRY_LABELS, useStudentCredit } from "../api/credits";
import { ApplyCreditDialog } from "./ApplyCreditDialog";
import { PayBackCreditDialog } from "./PayBackCreditDialog";

/* Student account · Credit: the credit's history, applying it to an invoice and paying it back */
export function AccountCreditTab({
  studentId,
  name,
  statement: s
}: {
  studentId: string;
  name: string;
  statement: Statement;
}) {
  const { can } = useAuth();
  const money = useMoney();
  const credit = useStudentCredit(studentId);
  const [applying, setApplying] = useState(false);
  const [payingBack, setPayingBack] = useState(false);
  const balance = credit.data?.balance ?? s.credit.balance;
  const open = s.invoices.filter(isOpen);

  return (
    <Card
      flush
      title={
        <>
          Credit <span className="amount">{money(balance)}</span>
        </>
      }
      subtitle="Money kept from overpayments. Use it on an open invoice, or pay it back to the family."
      actions={
        <>
          {can("finance.credits.apply") && balance > 0 && open.length > 0 && (
            <Button size="sm" icon={<PiggyBank />} onClick={() => setApplying(true)}>
              Apply to invoice
            </Button>
          )}
          {can("finance.payments.refund") && balance > 0 && (
            <Button size="sm" icon={<Undo2 />} onClick={() => setPayingBack(true)}>
              Pay back
            </Button>
          )}
        </>
      }
    >
      <DataTable
        rows={credit.data?.entries}
        rowKey={e => e.id}
        loading={credit.isLoading}
        error={credit.error}
        onRetry={() => void credit.refetch()}
        columns={[
          {
            key: "createdAt",
            header: "When",
            render: e => <span className="nowrap">{formatDateTime(e.createdAt)}</span>
          },
          { key: "entryType", header: "What", render: e => CREDIT_ENTRY_LABELS[e.entryType] ?? enumLabel(e.entryType) },
          {
            key: "invoice",
            header: "Invoice",
            render: e =>
              e.invoice ? <span className="mono">{e.invoice.invoiceNumber}</span> : <span className="muted">—</span>
          },
          { key: "notes", header: "Notes", render: e => e.notes ?? <span className="muted">—</span> },
          {
            key: "amount",
            header: "Amount",
            align: "right",
            render: e => (
              <span className={`amount${e.entryType === "APPLIED" || e.entryType === "REFUNDED" ? " negative" : ""}`}>
                {e.entryType === "APPLIED" || e.entryType === "REFUNDED"
                  ? money(-Math.abs(e.amount))
                  : money(Math.abs(e.amount))}
              </span>
            )
          }
        ]}
        empty={
          <EmptyState
            icon={<PiggyBank />}
            title="No credit history"
            message="Credit appears when a payment is more than an invoice's balance."
          />
        }
      />
      <ApplyCreditDialog
        open={applying}
        onClose={() => setApplying(false)}
        credit={balance}
        invoices={open.map(i => ({ id: i.id, invoiceNumber: i.invoiceNumber, balance: i.balance, dueDate: i.dueDate }))}
      />
      <PayBackCreditDialog
        studentId={studentId}
        studentName={name}
        credit={balance}
        open={payingBack}
        onClose={() => setPayingBack(false)}
      />
    </Card>
  );
}
