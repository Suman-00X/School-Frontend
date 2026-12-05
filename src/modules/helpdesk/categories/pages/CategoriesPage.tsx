import { useState } from "react";
import { ArrowDown, ArrowUp, FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { isApiError } from "@/common/api";
import { useApiGet, useApiMutation } from "@/common/hooks";
import { Badge, Button, Card, DataTable, EmptyState, Page, PageIntro, useConfirm, useToast } from "@/common/ui";
import { useAuth } from "@/common/auth";
import { groupLabel, personName } from "../../shared/api/helpdesk";
import "../../shared/components/helpdesk.css";
import {
  CATEGORIES_PATH,
  removeCategory,
  reorderCategories,
  updateCategory,
  type HelpdeskCategory
} from "../api/categories";
import { CategoryDrawer } from "../components/CategoryDrawer";

const INVALIDATE = [CATEGORIES_PATH, "/helpdesk/me/categories", "/me/helpdesk/categories"];

/* HD-06 · Categories: what tickets are about, in the order raisers see them. Each has who may
   raise in it, its handlers (any staff or teacher), whether raisers may stay anonymous, and
   whether it takes new tickets. Helpdesk managers and admins edit them; only admins add and
   remove them (a category with tickets can't be removed: disable it instead). */
export default function CategoriesPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const { can } = useAuth();
  const canCreate = can("helpdesk.categories.create");
  const canRemove = can("helpdesk.categories.remove");
  const list = useApiGet<HelpdeskCategory[]>(CATEGORIES_PATH);
  const [drawer, setDrawer] = useState<{ category: HelpdeskCategory | null } | null>(null);
  const reorder = useApiMutation(reorderCategories, { invalidate: INVALIDATE });
  const update = useApiMutation(updateCategory, { invalidate: INVALIDATE });
  const remove = useApiMutation(removeCategory, { invalidate: INVALIDATE });
  const rows = list.data ?? [];

  const move = (index: number, by: -1 | 1) => {
    const ids = rows.map(c => c.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id!);
    reorder.mutate(ids, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };

  const askRemove = async (c: HelpdeskCategory) => {
    const ok = await confirm({
      title: `Remove ${c.name}?`,
      message: "Only a category that never had a ticket can be removed. Otherwise, disable it.",
      confirmLabel: "Remove"
    });
    if (!ok) return;
    remove.mutate(c.id, {
      onSuccess: res => toast.success(res.message),
      onError: async err => {
        if (!isApiError(err) || err.status !== 409 || !c.isEnabled) return toast.error(err);
        /* It has tickets: offer to disable it instead */
        const disable = await confirm({
          title: `${c.name} can't be removed`,
          message: err.message,
          confirmLabel: "Disable it",
          tone: "primary"
        });
        if (disable)
          update.mutate(
            { id: c.id, isEnabled: false },
            { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) }
          );
      }
    });
  };

  const newButton = canCreate ? (
    <Button variant="primary" icon={<Plus />} onClick={() => setDrawer({ category: null })}>
      New category
    </Button>
  ) : undefined;

  return (
    <Page>
      <PageIntro actions={newButton}>
        What tickets are about, who may raise them and who handles them. Raisers see them in this order.
      </PageIntro>
      <Card flush>
        <DataTable
          rows={list.data}
          rowKey={c => c.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          onRowClick={c => setDrawer({ category: c })}
          empty={
            <EmptyState
              icon={<FolderTree />}
              title="No categories"
              message={
                canCreate ? "Add one so people can raise tickets." : "A helpdesk manager or an admin adds categories."
              }
              actions={newButton}
            />
          }
          columns={[
            {
              key: "order",
              header: "",
              width: 64,
              render: c => {
                const i = rows.findIndex(r => r.id === c.id);
                return (
                  <div className="row-actions" onClick={e => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<ArrowUp />}
                      disabled={i === 0 || reorder.isPending}
                      onClick={() => move(i, -1)}
                      aria-label={`Move ${c.name} up`}
                      title="Move up"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<ArrowDown />}
                      disabled={i === rows.length - 1 || reorder.isPending}
                      onClick={() => move(i, 1)}
                      aria-label={`Move ${c.name} down`}
                      title="Move down"
                    />
                  </div>
                );
              }
            },
            {
              key: "name",
              primary: true,
              header: "Category",
              render: c => (
                <span className="hd-subject-cell">
                  <strong>{c.name}</strong>
                  <span className="small muted" title={c.description ?? undefined}>
                    {c.description || "—"}
                  </span>
                </span>
              )
            },
            {
              key: "raisers",
              header: "Who may raise",
              render: c => <span className="small">{c.raiserGroups.map(groupLabel).join(", ")}</span>
            },
            {
              key: "handlers",
              header: "Handlers",
              render: c =>
                c.handlers.length ? (
                  <span className="small" title={c.handlers.map(personName).join(", ")}>
                    {c.handlers.length <= 2
                      ? c.handlers.map(personName).join(", ")
                      : `${personName(c.handlers[0])} and ${c.handlers.length - 1} more`}
                  </span>
                ) : (
                  <Badge tone="warning">None yet</Badge>
                )
            },
            /* SLA disabled (D-89): a "Reply / resolve within" column */
            {
              key: "anonymous",
              header: "Anonymous",
              render: c => (c.allowAnonymous ? <Badge tone="info">Allowed</Badge> : <span className="muted">No</span>)
            },
            {
              key: "status",
              header: "Status",
              render: c =>
                c.isEnabled ? (
                  <Badge tone="success" dot>
                    Enabled
                  </Badge>
                ) : (
                  <Badge dot>Disabled</Badge>
                )
            },
            {
              key: "actions",
              header: "",
              align: "right",
              width: 84,
              render: c => (
                <div className="row-actions" onClick={e => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Pencil />}
                    onClick={() => setDrawer({ category: c })}
                    aria-label={`Edit ${c.name}`}
                    title="Edit"
                  />
                  {canRemove && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 />}
                      onClick={() => void askRemove(c)}
                      aria-label={`Remove ${c.name}`}
                      title="Remove"
                    />
                  )}
                </div>
              )
            }
          ]}
        />
      </Card>
      <CategoryDrawer open={!!drawer} category={drawer?.category ?? null} onClose={() => setDrawer(null)} />
    </Page>
  );
}
