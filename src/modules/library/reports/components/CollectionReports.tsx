import { Link } from "react-router-dom";
import { BarList, Card, DataTable, RoleBadge, StatTile, StatTiles } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { CopyStatusBadge } from "../../shared/components/LibraryBits";
import { ITEM_TYPE_LABELS } from "../../shared/utils/labels";
import type { Acquisitions, Inactive, MostBorrowed } from "../api/types";
import type { ReportBodyProps } from "./reportBodyProps";

export function MostBorrowedReport({ data, tableProps, empty }: ReportBodyProps) {
  const d = data as MostBorrowed | undefined;
  return (
    <>
      <Card title="Loans per title" subtitle={d ? `${formatDate(d.from)} – ${formatDate(d.to)}` : undefined}>
        {d ? (
          <BarList
            ariaLabel="Loans per title"
            items={d.titles.map(t => ({
              key: t.bookId,
              label: t.title,
              value: t.loans,
              note: `${t.borrowers} different borrower${t.borrowers === 1 ? "" : "s"}`,
              to: `/library/books/${t.bookId}`
            }))}
            empty="Nothing was borrowed in this period"
          />
        ) : (
          <div className="skeleton" style={{ height: 160 }} />
        )}
      </Card>
      <DataTable
        rows={d?.titles}
        rowKey={t => t.bookId}
        {...tableProps}
        empty={empty("Nothing was borrowed in this period")}
        columns={[
          { key: "title", header: "Title", render: t => <Link to={`/library/books/${t.bookId}`}>{t.title}</Link> },
          { key: "authors", header: "Authors" },
          { key: "category", header: "Category", render: t => t.category ?? <span className="muted">—</span> },
          { key: "loans", header: "Loans", align: "right", render: t => <span className="num">{t.loans}</span> },
          {
            key: "borrowers",
            header: "Borrowers",
            align: "right",
            render: t => <span className="num">{t.borrowers}</span>
          }
        ]}
      />
    </>
  );
}

export function InactiveBorrowersReport({ data, tableProps, empty }: ReportBodyProps) {
  const d = data as Inactive | undefined;
  return (
    <>
      <StatTiles>
        <StatTile
          label="Inactive borrowers"
          value={d?.count}
          loading={!d}
          hint={d ? `No loan since ${formatDate(d.since)}` : " "}
        />
      </StatTiles>
      <DataTable
        rows={d?.borrowers}
        rowKey={b => b.userId}
        {...tableProps}
        empty={empty("Everyone has borrowed since then")}
        columns={[
          { key: "name", header: "Name", render: b => <Link to={`/library/borrowers/${b.userId}`}>{b.name}</Link> },
          { key: "role", header: "Role", render: b => <RoleBadge role={b.role} /> },
          { key: "className", header: "Class", render: b => b.className || <span className="muted">—</span> },
          {
            key: "lastIssuedOn",
            header: "Last borrowed",
            render: b => (b.lastIssuedOn ? formatDate(b.lastIssuedOn) : <span className="muted">Never</span>)
          },
          {
            key: "loansEver",
            header: "Loans ever",
            align: "right",
            render: b => <span className="num">{b.loansEver}</span>
          }
        ]}
      />
    </>
  );
}

export function AcquisitionsReport({ data, money, tableProps, empty }: ReportBodyProps) {
  const d = data as Acquisitions | undefined;
  return (
    <>
      <StatTiles>
        <StatTile
          label="Copies added"
          value={d?.count}
          loading={!d}
          hint={d ? `${formatDate(d.from)} – ${formatDate(d.to)}` : " "}
        />
        <StatTile
          label="Total value"
          value={d && money(d.totalValue)}
          loading={!d}
          hint="Copies without a price count as 0"
        />
      </StatTiles>
      <DataTable
        rows={d?.copies}
        rowKey={c => c.id}
        {...tableProps}
        empty={empty("No copies were added in this period")}
        columns={[
          {
            key: "acquiredOn",
            header: "Acquired",
            render: c => <span className="nowrap">{formatDate(c.acquiredOn)}</span>
          },
          { key: "accessionNumber", header: "Copy", render: c => <span className="mono">{c.accessionNumber}</span> },
          { key: "title", header: "Title" },
          { key: "authors", header: "Authors" },
          { key: "itemType", header: "Type", render: c => ITEM_TYPE_LABELS[c.itemType] },
          { key: "source", header: "Source", render: c => c.source ?? <span className="muted">—</span> },
          {
            key: "price",
            header: "Price",
            align: "right",
            render: c =>
              c.price === null ? <span className="muted">—</span> : <span className="num">{money(c.price)}</span>
          },
          { key: "status", header: "Status", render: c => <CopyStatusBadge status={c.status} /> }
        ]}
      />
    </>
  );
}
