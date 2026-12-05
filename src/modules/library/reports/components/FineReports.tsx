import { Link } from "react-router-dom";
import { BarList, Card, DataTable, RoleBadge, StatTile, StatTiles } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { FINE_METHOD_LABELS } from "../../shared/utils/labels";
import type { FineMethod } from "../../shared/api/types";
import type { FinesCollected, FinesOutstanding } from "../api/types";
import type { ReportBodyProps } from "./reportBodyProps";

export function FinesCollectedReport({ data, money, tableProps, empty }: ReportBodyProps) {
  const d = data as FinesCollected | undefined;
  const methods = d ? (Object.entries(d.byMethod) as [FineMethod, number][]) : [];
  return (
    <>
      <StatTiles>
        <StatTile
          label="Collected"
          value={d && money(d.collected)}
          loading={!d}
          hint="Cash, UPI and card (credit is not new money)"
        />
        <StatTile
          label="Waived"
          value={d && money(d.waived)}
          loading={!d}
          hint={d ? `${d.waivers} waiver${d.waivers === 1 ? "" : "s"}` : " "}
        />
        <StatTile
          label="Payments"
          value={d?.payments.length}
          loading={!d}
          hint={d ? `${formatDate(d.from)} – ${formatDate(d.to)}` : " "}
        />
      </StatTiles>
      {d && methods.length > 0 && (
        <Card title="By method">
          <BarList
            ariaLabel="Fines collected by method"
            formatValue={v => money(v)}
            items={methods.map(([k, v]) => ({
              key: k,
              label: FINE_METHOD_LABELS[k] + (k === "LIBRARY_CREDIT" ? " (not cash)" : ""),
              value: v
            }))}
          />
        </Card>
      )}
      <DataTable
        rows={d?.payments}
        rowKey={p => p.id}
        {...tableProps}
        empty={empty("No payments in this period")}
        columns={[
          { key: "paidOn", header: "Date", render: p => <span className="nowrap">{formatDate(p.paidOn)}</span> },
          { key: "receiptNumber", header: "Receipt", render: p => <span className="mono">{p.receiptNumber}</span> },
          {
            key: "borrower",
            header: "Borrower",
            render: p => <Link to={`/library/borrowers/${p.borrowerUserId}`}>{p.borrower}</Link>
          },
          { key: "className", header: "Class", render: p => p.className || <span className="muted">—</span> },
          { key: "title", header: "For", render: p => p.title },
          { key: "method", header: "Method", render: p => FINE_METHOD_LABELS[p.method] },
          {
            key: "amount",
            header: "Amount",
            align: "right",
            render: p => <span className="num">{money(p.amount)}</span>
          }
        ]}
      />
    </>
  );
}

export function FinesOutstandingReport({ data, money, tableProps, empty }: ReportBodyProps) {
  const d = data as FinesOutstanding | undefined;
  return (
    <>
      <StatTiles>
        <StatTile
          label="Outstanding"
          value={d && money(d.total)}
          loading={!d}
          hint={d ? `As of ${formatDate(d.asOf)}, late fines so far included` : " "}
          hintTone={d?.total ? "warn" : undefined}
        />
        <StatTile label="Borrowers owing" value={d?.borrowers.length} loading={!d} hint=" " />
      </StatTiles>
      <DataTable
        rows={d?.borrowers}
        rowKey={b => b.borrowerUserId}
        {...tableProps}
        empty={empty("Nobody owes a fine")}
        columns={[
          {
            key: "borrower",
            header: "Borrower",
            render: b => <Link to={`/library/borrowers/${b.borrowerUserId}`}>{b.borrower}</Link>
          },
          { key: "role", header: "Role", render: b => <RoleBadge role={b.role} /> },
          { key: "className", header: "Class", render: b => b.className || <span className="muted">—</span> },
          { key: "loans", header: "Loans", align: "right", render: b => <span className="num">{b.loans}</span> },
          {
            key: "outstanding",
            header: "Outstanding",
            align: "right",
            render: b => <strong className="num">{money(b.outstanding)}</strong>
          }
        ]}
      />
    </>
  );
}
