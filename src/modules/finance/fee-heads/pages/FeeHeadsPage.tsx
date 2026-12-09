/* FI-01 · Fee heads: what the school charges for (list + drawer) */
import { useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiList, useApiMutation, useListParams } from "@/common/hooks";
import { Badge, Button, Card, DataTable, EmptyState, PageHeader, useConfirm, useToast, Explained } from "@/common/ui";
import { FEE_HEADS_PATH, removeFeeHead, type FeeHead } from "../api/feeHeads";
import { FeeHeadDrawer } from "../components/FeeHeadDrawer";

const IN_USE = "Used by a fee structure, concession or invoice: it can't be removed";

export default function FeeHeadsPage() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { params, setPage } = useListParams({});
  const list = useApiList<FeeHead>(FEE_HEADS_PATH, { page: params.page, limit: params.limit });
  const [drawer, setDrawer] = useState<{ head: FeeHead | null } | null>(null);
  const canManage = can("finance.feeHeads.manage");
  const remove = useApiMutation(removeFeeHead, { invalidate: [FEE_HEADS_PATH] });

  /* Only unused heads (the button is disabled otherwise; the server's 409 names what uses it) */
  const askRemove = async (h: FeeHead) => {
    const ok = await confirm({
      title: `Remove ${h.name}?`,
      message: `${h.name} (${h.code}) will no longer be offered for new fee structures and concessions.`,
      confirmLabel: "Remove fee head"
    });
    if (ok) remove.mutate(h.id, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };

  const newButton = canManage && (
    <Button variant="primary" icon={<Plus />} onClick={() => setDrawer({ head: null })}>
      New fee head
    </Button>
  );

  return (
    <div className="stack">
      <PageHeader
        title="Fee heads"
        subtitle="What the school charges for. Fee structures set the amount of each head per class."
        actions={newButton}
      />
      <Card flush>
        <DataTable
          rows={list.rows}
          rowKey={h => h.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          onRowClick={h => setDrawer({ head: h })}
          empty={
            <EmptyState
              icon={<Tags />}
              title="No fee heads yet"
              message="Add fee heads such as Tuition, Transport, Exam"
              actions={newButton}
            />
          }
          columns={[
            { key: "name", header: "Name", render: h => <strong style={{ fontWeight: 550 }}>{h.name}</strong> },
            { key: "code", header: "Code", width: 120, render: h => <span className="mono">{h.code}</span> },
            {
              key: "description",
              header: "Description",
              render: h => <span className="muted">{h.description || "—"}</span>
            },
            {
              key: "inUse",
              header: "",
              width: 90,
              render: h =>
                h.inUse ? (
                  <Explained text={IN_USE}>
                    <Badge>In use</Badge>
                  </Explained>
                ) : null
            },
            {
              key: "actions",
              header: "",
              align: "right",
              width: 84,
              render: h =>
                canManage && (
                  <div className="row-actions" onClick={e => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Pencil />}
                      onClick={() => setDrawer({ head: h })}
                      aria-label={`Edit ${h.name}`}
                      title="Edit"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 />}
                      onClick={() => void askRemove(h)}
                      disabled={h.inUse}
                      aria-label={`Remove ${h.name}`}
                      title={h.inUse ? IN_USE : "Remove"}
                    />
                  </div>
                )
            }
          ]}
        />
      </Card>
      <FeeHeadDrawer open={!!drawer} head={drawer?.head ?? null} canEdit={canManage} onClose={() => setDrawer(null)} />
    </div>
  );
}
