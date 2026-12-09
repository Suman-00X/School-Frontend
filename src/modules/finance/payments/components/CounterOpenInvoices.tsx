import { CheckCircle2 } from "lucide-react";
import { Card, EmptyState, ErrorState, Skeleton } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { useMoney } from "@/common/hooks";
import { InvoiceStatus } from "../../shared/components/FinanceStatus";
import type { Invoice } from "../../invoices/api/invoices";

/* FI-08 · The student's open invoices, oldest due first; one is picked to be paid */
export function CounterOpenInvoices({
  loading,
  error,
  onRetry,
  invoices,
  picked,
  onPick
}: {
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  invoices: Invoice[];
  picked: string;
  onPick: (id: string) => void;
}) {
  const money = useMoney();
  return (
    <Card flush title="Open invoices" subtitle="Oldest due first. Pick the one being paid.">
      {error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <div className="table-shell">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Invoice</th>
                  <th scope="col">Installment</th>
                  <th scope="col">Due</th>
                  <th scope="col" className="align-right">
                    Balance
                  </th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 3 }, (_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 5 }, (_, j) => (
                          <td key={j}>
                            <Skeleton width="70%" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : invoices.map(i => (
                      <tr
                        key={i.id}
                        className={`pick-row clickable${i.id === picked ? " is-picked" : ""}`}
                        onClick={() => onPick(i.id)}
                        tabIndex={0}
                        onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(i.id))}
                        aria-selected={i.id === picked}
                      >
                        <td className="mono nowrap">{i.invoiceNumber}</td>
                        <td>{i.installment?.name ?? "—"}</td>
                        <td className="nowrap">{formatDate(i.dueDate)}</td>
                        <td className="align-right amount">
                          {money(i.balance)}
                          {i.lateFee > 0 && <div className="small muted">incl. late fee {money(i.lateFee)}</div>}
                        </td>
                        <td>
                          <InvoiceStatus status={i.status} overdue={i.isOverdue} />
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
          {!loading && invoices.length === 0 && (
            <div className="table-empty">
              <EmptyState
                icon={<CheckCircle2 />}
                title="Nothing due"
                message="This student has no open invoices this year."
              />
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
