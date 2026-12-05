import { Wallet } from "lucide-react";
import { Alert, DataTable, EmptyState, ErrorState, Kpi, SkeletonBlock } from "@/common/ui";
import { formatDate, formatMoney } from "@/common/utils/format";
import { useSchoolCurrency } from "@/common/hooks";
import type { LibraryAccount } from "../api/library";

/* PO-07 · Library · Fines: each borrower's account, fines due and payments (paid at the desk) */
export function MyFinesTab({
  accounts,
  error,
  onRetry,
  who,
  forFamily
}: {
  accounts: LibraryAccount[] | undefined;
  error: unknown;
  onRetry: () => void;
  who: string;
  forFamily: boolean;
}) {
  const currency = useSchoolCurrency();
  const money = (n: number) => formatMoney(n, currency);
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (!accounts)
    return (
      <div className="card-body">
        <SkeletonBlock lines={6} />
      </div>
    );
  const shown = accounts.filter(a => (who ? a.borrower.id === who : true));
  if (!shown.length) return <EmptyState icon={<Wallet />} title="No library account yet" />;

  return (
    <div className="card-body stack">
      {shown.map(a => (
        <section key={a.borrower.id} className="stack-sm">
          {forFamily && <h3>{a.borrower.name}</h3>}
          <div className="kpis">
            <Kpi
              label="Fines due"
              value={
                <span className={a.finesOutstanding > 0 ? "po-danger" : undefined}>{money(a.finesOutstanding)}</span>
              }
              hint="Paid at the library desk"
            />
            <Kpi label="Credit" value={money(a.credit)} />
            <Kpi label="Books out" value={a.openLoans} />
            <Kpi
              label="Overdue"
              value={<span className={a.overdueLoans > 0 ? "po-danger" : undefined}>{a.overdueLoans}</span>}
            />
          </div>
          {!a.canBorrow && (
            <Alert tone="warning" title="Borrowing is paused">
              {a.blocks.map(b => (
                <div key={b.reason}>{b.message}.</div>
              ))}
            </Alert>
          )}
          {a.loansWithFines.length > 0 && (
            <DataTable
              rows={a.loansWithFines}
              rowKey={l => l.loanId}
              columns={[
                { key: "title", header: "Book", render: l => l.title },
                { key: "dueDate", header: "Due", render: l => <span className="nowrap">{formatDate(l.dueDate)}</span> },
                {
                  key: "charges",
                  header: "Charges",
                  render: l =>
                    [
                      l.lateFine && `Late ${money(l.lateFine)}`,
                      l.lostCharge && `Lost ${money(l.lostCharge)}`,
                      l.damageCharge && `Damage ${money(l.damageCharge)}`
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"
                },
                {
                  key: "paid",
                  header: "Paid or waived",
                  align: "right",
                  render: l => <span className="po-num">{money(l.finePaid + l.fineWaived)}</span>
                },
                {
                  key: "due",
                  header: "Due now",
                  align: "right",
                  render: l => <strong className="po-num">{money(l.fineOutstanding)}</strong>
                }
              ]}
            />
          )}
          {a.payments.length > 0 && (
            <DataTable
              rows={a.payments}
              rowKey={p => p.id}
              columns={[
                { key: "paidAt", header: "Paid", render: p => <span className="nowrap">{formatDate(p.paidAt)}</span> },
                { key: "title", header: "For", render: p => p.title },
                {
                  key: "receiptNumber",
                  header: "Receipt",
                  render: p => <span className="mono">{p.receiptNumber}</span>
                },
                {
                  key: "amount",
                  header: "Amount",
                  align: "right",
                  render: p => <span className="po-num">{money(p.amount)}</span>
                }
              ]}
            />
          )}
          {!a.loansWithFines.length && !a.payments.length && (
            <p className="muted">No fines. Thank you for returning books on time.</p>
          )}
        </section>
      ))}
    </div>
  );
}
