import { Link } from "react-router-dom";
import { DataTable, RoleBadge, StatTile, StatTiles, type Column } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import type { CurrentLoans, LoanRow, Overdue } from "../api/types";
import type { ReportBodyProps } from "./reportBodyProps";

const loanColumns = (money: (n: number) => string): Column<LoanRow>[] => [
  {
    key: "title",
    header: "Title",
    render: r => (
      <div style={{ minWidth: 0, maxWidth: 260 }}>
        <Link to={`/library/loans/${r.loanId}`} className="person-name" title={r.title}>
          {r.title}
        </Link>
        <div className="person-sub mono">{r.accessionNumber}</div>
      </div>
    )
  },
  { key: "borrower", header: "Borrower", render: r => r.borrower },
  { key: "role", header: "Role", render: r => <RoleBadge role={r.role} /> },
  { key: "className", header: "Class", render: r => r.className || <span className="muted">—</span> },
  { key: "issuedOn", header: "Issued", render: r => <span className="nowrap">{formatDate(r.issuedOn)}</span> },
  {
    key: "dueDate",
    header: "Due",
    render: r => <span className={`nowrap${r.daysOverdue ? " text-danger" : ""}`}>{formatDate(r.dueDate)}</span>
  },
  {
    key: "daysOverdue",
    header: "Days late",
    align: "right",
    render: r =>
      r.daysOverdue ? <span className="num text-danger">{r.daysOverdue}</span> : <span className="muted">—</span>
  },
  { key: "renewals", header: "Renewals", align: "right", render: r => <span className="num">{r.renewals}</span> },
  {
    key: "lateFine",
    header: "Late fine so far",
    align: "right",
    render: r => (r.lateFine ? <span className="num">{money(r.lateFine)}</span> : <span className="muted">—</span>)
  },
  {
    key: "fineOutstanding",
    header: "Outstanding",
    align: "right",
    render: r =>
      r.fineOutstanding ? <strong className="num">{money(r.fineOutstanding)}</strong> : <span className="muted">—</span>
  }
];

export function CurrentLoansReport({ data, money, tableProps, empty }: ReportBodyProps) {
  const m = (n: number) => money(n);
  const d = data as CurrentLoans | undefined;
  return (
    <>
      <StatTiles>
        <StatTile label="On loan" value={d?.count} loading={!d} hint={d ? `As of ${formatDate(d.asOf)}` : " "} />
        <StatTile
          label="Overdue"
          value={d?.overdue}
          loading={!d}
          hint={d && d.count ? `${Math.round((d.overdue / d.count) * 100)}% of loans` : " "}
          hintTone={d?.overdue ? "bad" : undefined}
        />
      </StatTiles>
      <DataTable
        rows={d?.loans}
        rowKey={r => r.loanId}
        columns={loanColumns(m)}
        {...tableProps}
        empty={empty("No books on loan")}
      />
    </>
  );
}

export function OverdueReport({ data, money, tableProps, empty }: ReportBodyProps) {
  const m = (n: number) => money(n);
  const d = data as Overdue | undefined;
  return (
    <>
      <StatTiles>
        <StatTile
          label="Overdue"
          value={d?.count}
          loading={!d}
          hint={d ? `As of ${formatDate(d.asOf)}` : " "}
          hintTone={d?.count ? "bad" : undefined}
        />
        <StatTile
          label="Late fines so far"
          value={d && money(d.finesAccrued)}
          loading={!d}
          hint="Still growing while the books are out"
        />
      </StatTiles>
      <DataTable
        rows={d?.loans}
        rowKey={r => r.loanId}
        columns={loanColumns(m)}
        {...tableProps}
        empty={empty("Nothing is overdue")}
      />
    </>
  );
}
