import { useState } from "react";
import { Coins, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiList, useApiMutation, useListParams, useSchoolCurrency } from "@/common/hooks";
import { Button, Card, DataTable, EmptyState, Page, PageIntro, useConfirm, useToast, type Column } from "@/common/ui";
import { formatMoney } from "@/common/utils/format";
import { FEE_SLABS_PATH, removeFeeSlab, type FeeSlab } from "../api/feeSlabs";
import { FeeSlabDialog } from "../components/FeeSlabDialog";

/* TR-05 · Fee slabs (AUD-032): monthly fee bands that stops can charge instead of their own fee.
   Transport fee structures bill each student at their stop's fee, by the month. */
export default function FeeSlabsPage() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const currency = useSchoolCurrency();
  const { params, setPage } = useListParams({});
  const list = useApiList<FeeSlab>(FEE_SLABS_PATH, params);
  const remove = useApiMutation(removeFeeSlab, { invalidate: [FEE_SLABS_PATH] });
  const canManage = can("transport.feeSlabs.manage");
  const [editing, setEditing] = useState<FeeSlab | "new" | null>(null);

  const removeSlab = async (slab: FeeSlab) => {
    const ok = await confirm({
      title: `Remove ${slab.name}?`,
      message: "No stop uses it, so no fee changes.",
      confirmLabel: "Remove slab"
    });
    if (ok) remove.mutate(slab.id, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };

  const newButton = canManage && (
    <Button variant="primary" icon={<Plus />} onClick={() => setEditing("new")}>
      New slab
    </Button>
  );

  const columns: Column<FeeSlab>[] = [
    { key: "name", header: "Name", primary: true, render: s => <span style={{ fontWeight: 550 }}>{s.name}</span> },
    {
      key: "fee",
      header: "Monthly fee",
      align: "right",
      render: s => <span className="amount">{formatMoney(s.monthlyFee, currency)}</span>
    },
    { key: "stops", header: "Stops", align: "right", width: 80, render: s => s.stops },
    { key: "description", header: "Description", render: s => s.description ?? <span className="muted">—</span> },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "",
            width: 90,
            align: "right" as const,
            render: (s: FeeSlab) => (
              <span className="row" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Pencil />}
                  aria-label={`Edit ${s.name}`}
                  title="Edit"
                  onClick={() => setEditing(s)}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 />}
                  aria-label={`Remove ${s.name}`}
                  disabled={s.stops > 0}
                  title={s.stops > 0 ? "Stops use this slab: give them another fee first" : "Remove"}
                  onClick={() => void removeSlab(s)}
                />
              </span>
            )
          }
        ]
      : [])
  ];

  return (
    <Page>
      <PageIntro as="div" actions={newButton}>
        Monthly fee bands. A stop on a slab charges the slab's fee; transport fee structures bill it by the month.
      </PageIntro>
      <Card flush>
        <DataTable
          columns={columns}
          rows={list.rows}
          rowKey={s => s.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          empty={
            <EmptyState
              icon={<Coins />}
              title="No fee slabs"
              message="Stops charge their own monthly fee. Add slabs (by distance or zone) to price many stops at once."
              actions={newButton}
            />
          }
        />
      </Card>
      <FeeSlabDialog
        open={editing !== null}
        slab={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
      />
    </Page>
  );
}
