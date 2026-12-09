import { useState, type ReactNode } from "react";
import { ChartColumn, Table2 } from "lucide-react";
import { Button, Card, Skeleton } from "@/common/ui";
import "../../shared/components/helpdesk.css";

/* A chart in a card, with a "Table" toggle that swaps the chart for the same numbers as a table
   (in the same place and at least the same height). (Same as the reports module's; modules
   don't import each other's shared code.) */
export function ChartCard({
  title,
  subtitle,
  chart,
  table,
  legend,
  loading,
  minHeight = 240
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  chart: ReactNode;
  table: ReactNode;
  legend?: ReactNode;
  loading?: boolean;
  minHeight?: number;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Card
      title={title}
      subtitle={subtitle}
      className="hd-chart-card"
      actions={
        <Button
          size="sm"
          variant="ghost"
          icon={asTable ? <ChartColumn /> : <Table2 />}
          onClick={() => setAsTable(t => !t)}
          aria-pressed={asTable}
        >
          {asTable ? "Chart" : "Table"}
        </Button>
      }
    >
      <div style={{ minHeight }}>
        {loading ? (
          <Skeleton height={minHeight - 20} />
        ) : asTable ? (
          <div className="hd-chart-table">{table}</div>
        ) : (
          <div className="stack-sm">
            {legend}
            {chart}
          </div>
        )}
      </div>
    </Card>
  );
}

/* A small plain table for a chart's "Table" view */
export function MiniTable({ head, rows }: { head: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th scope="col" key={i} className={i > 0 ? "align-right" : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td
                  key={j}
                  className={j > 0 ? "align-right" : undefined}
                  style={j > 0 ? { fontVariantNumeric: "tabular-nums" } : undefined}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
