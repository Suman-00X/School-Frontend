import { useState } from "react";
import { Link } from "react-router-dom";
import { PackageCheck, PackagePlus } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiGet, useMoney } from "@/common/hooks";
import { Button, Card, DataTable, EmptyState } from "@/common/ui";
import { formatDate, plural } from "@/common/utils/format";
import type { Item } from "../../items/api/items";
import { qty, type Unit } from "../../shared/utils/format";
import { MovementDrawer } from "../../stock/components/MovementDrawer";
import { useAllVendors } from "../../vendors/api/vendors";
import { REPORTS_PATH, type LowStock, type LowStockRow } from "../api/reports";
import { ExportButtons } from "./ExportButtons";

/* IN-05 Low stock: items at or below their reorder level, largest shortfall first */
export function LowStockPanel() {
  const { can } = useAuth();
  const money = useMoney({ missingAsZero: true });
  const report = useApiGet<LowStock>(`${REPORTS_PATH}/low-stock`);
  const vendors = useAllVendors(can("inventory.vendors.read") && can("inventory.stock.move"));
  const [receiving, setReceiving] = useState<LowStockRow | null>(null);
  const rows = [...(report.data?.items ?? [])].sort((a, b) => b.shortfall - a.shortfall);

  /* The receipt form needs the item's stock facts; the report row has them (discontinued items are never listed) */
  const asItem = (r: LowStockRow) =>
    ({
      id: r.id,
      sku: r.sku,
      name: r.name,
      unit: r.unit as Unit,
      stockOnHand: r.stockOnHand,
      averageUnitCost: r.averageUnitCost,
      reorderLevel: r.reorderLevel,
      discontinued: false
    }) as Item;

  return (
    <Card flush>
      <div className="filter-bar">
        <span className="small muted" style={{ alignSelf: "center" }}>
          {report.data ? `As of ${formatDate(report.data.asOf)} · ${plural(rows.length, "item")}` : " "}
        </span>
        <div style={{ marginLeft: "auto" }}>
          <ExportButtons report="low-stock" />
        </div>
      </div>
      <DataTable
        rows={report.data ? rows : undefined}
        rowKey={r => r.id}
        loading={report.isLoading}
        error={report.error}
        onRetry={() => void report.refetch()}
        empty={<EmptyState icon={<PackageCheck />} title="All items are above their reorder level" />}
        columns={[
          { key: "sku", header: "SKU", render: r => <span className="mono small nowrap">{r.sku}</span> },
          {
            key: "name",
            header: "Item",
            render: r => (can("inventory.items.read") ? <Link to={`/inventory/items/${r.id}`}>{r.name}</Link> : r.name)
          },
          { key: "category", header: "Category", render: r => r.categoryName ?? <span className="muted">—</span> },
          {
            key: "stock",
            header: "In stock",
            align: "right",
            render: r => (
              <strong className="in-num" style={{ color: "var(--danger-text)" }}>
                {qty(r.stockOnHand, r.unit)}
              </strong>
            )
          },
          {
            key: "reorder",
            header: "Reorder at",
            align: "right",
            render: r => <span className="in-num">{qty(r.reorderLevel, r.unit)}</span>
          },
          {
            key: "shortfall",
            header: "Shortfall",
            align: "right",
            render: r => <strong className="in-num">{qty(r.shortfall, r.unit)}</strong>
          },
          /* Vendor, cost and date of the last receipt in one column, so the row fits (U31) */
          {
            key: "received",
            header: "Last received",
            render: r =>
              r.lastReceivedOn ? (
                <div style={{ minWidth: 0 }}>
                  <div className="nowrap">
                    {formatDate(r.lastReceivedOn)}
                    {r.lastUnitCost !== null && <span className="in-num"> · {money(r.lastUnitCost)} each</span>}
                  </div>
                  {r.lastVendor && <div className="small muted in-cut">{r.lastVendor}</div>}
                </div>
              ) : (
                <span className="muted">Never</span>
              )
          },
          {
            key: "location",
            header: "Location",
            hideOnPhone: true,
            render: r =>
              r.location ? <span className="in-cut small">{r.location}</span> : <span className="muted">—</span>
          },
          {
            key: "receive",
            header: "",
            align: "right",
            render: r =>
              can("inventory.stock.move") && (
                <Button
                  size="sm"
                  icon={<PackagePlus />}
                  onClick={() => setReceiving(r)}
                  aria-label={`Receive ${r.name}`}
                  className="nowrap"
                >
                  Receive
                </Button>
              )
          }
        ]}
      />
      <MovementDrawer
        open={!!receiving}
        preset={
          receiving
            ? {
                item: asItem(receiving),
                type: "RECEIPT",
                vendorId: vendors.data?.find(v => v.name === receiving.lastVendor)?.id,
                unitCost: receiving.lastUnitCost ?? undefined
              }
            : undefined
        }
        onClose={() => setReceiving(null)}
      />
    </Card>
  );
}
