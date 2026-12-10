import { useState } from "react";
import { BookMarked, Plus } from "lucide-react";
import { useApiMutation } from "@/common/hooks";
import { Badge, Button, DataTable, EmptyState, useConfirm, useToast, type Column } from "@/common/ui";
import { formatDate, ordinal } from "@/common/utils/format";
import {
  HOLD_STATUS_LABELS,
  HOLD_STATUS_TONES,
  MY_FINES_PATH,
  MY_HOLDS_PATH,
  cancelHold,
  type Hold
} from "../api/library";
import { useOwnList } from "../hooks/useOwnList";
import { ReserveDrawer, type ReserveKid } from "./ReserveDrawer";

/* PO-07 · Library · Reservations: the queue, cancelling and reserving a book */
export function MyHoldsTab({
  view,
  who,
  forFamily,
  kids,
  selfPaused,
  page,
  onPage,
  canReserve
}: {
  view: string;
  who: string;
  forFamily: boolean;
  /* paused: why the child's borrowing (and so reserving) is paused, or null */
  kids: ReserveKid[];
  /* The same for someone reserving for themselves */
  selfPaused: string | null;
  page: number;
  onPage: (p: number) => void;
  canReserve: boolean;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useOwnList<Hold>(MY_HOLDS_PATH, view === "open" ? { open: true } : {}, who, page);
  const cancel = useApiMutation(cancelHold, { invalidate: [MY_HOLDS_PATH, MY_FINES_PATH] });
  const [reserving, setReserving] = useState(false);

  const askCancel = async (h: Hold) => {
    const ok = await confirm({
      title: `Cancel the reservation of ${h.book.title}?`,
      message: forFamily ? `${h.borrower.name} loses their place in the queue.` : "You lose your place in the queue.",
      confirmLabel: "Cancel reservation"
    });
    if (ok) cancel.mutate(h.id, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };

  const queue = (h: Hold) => {
    if (h.status === "READY")
      return h.pickupBy ? (
        <span className="po-success">Collect by {formatDate(h.pickupBy)}</span>
      ) : (
        <span className="po-success">Ready</span>
      );
    if (h.status !== "WAITING" || !h.queuePosition) return <span className="muted">—</span>;
    return forFamily
      ? `${ordinal(h.queuePosition)} in line`
      : h.queuePosition === 1
        ? "You are next in line"
        : `You are ${ordinal(h.queuePosition)} in line`;
  };

  const columns: Column<Hold>[] = [
    {
      key: "title",
      header: "Book",
      render: h => (
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 550 }}>{h.book.title}</div>
          <div className="small muted">{h.book.authors.join(", ")}</div>
        </div>
      )
    },
    ...(forFamily && !who ? [{ key: "borrower", header: "For", render: (h: Hold) => h.borrower.name }] : []),
    {
      key: "status",
      header: "Status",
      render: h => (
        <Badge tone={HOLD_STATUS_TONES[h.status]} dot>
          {HOLD_STATUS_LABELS[h.status]}
        </Badge>
      )
    },
    { key: "queue", header: "Queue", render: queue },
    {
      key: "requestedAt",
      header: "Reserved",
      render: h => <span className="nowrap">{formatDate(h.requestedAt)}</span>
    },
    {
      key: "actions",
      header: "",
      align: "right",
      width: 90,
      render: h =>
        canReserve && (h.status === "WAITING" || h.status === "READY") ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void askCancel(h)}
            loading={cancel.isPending && cancel.variables === h.id}
          >
            Cancel
          </Button>
        ) : null
    }
  ];

  /* Every child's borrowing is paused: reserving is too, and the line says why */
  const pausedKids = forFamily && kids.length > 0 && kids.every(k => k.paused) ? kids : [];
  const paused = selfPaused
    ? "Borrowing is paused, so you can't reserve books until that is settled (see Fines)."
    : pausedKids.length
      ? `Borrowing is paused for ${pausedKids.length === 1 ? pausedKids[0].name : "all your children"}, so books can't be reserved until that is settled: ${pausedKids.map(k => k.paused).join(". ")}.`
      : null;

  return (
    <>
      {canReserve && (
        <div className="row-between" style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)" }}>
          <span className={paused ? "small po-danger" : "small muted"}>
            {paused ?? "Reserve a book that is out, and the library keeps the next copy for you."}
          </span>
          <Button variant="primary" size="sm" icon={<Plus />} onClick={() => setReserving(true)} disabled={!!paused}>
            Reserve a book
          </Button>
        </div>
      )}
      <DataTable
        rows={list.rows}
        rowKey={h => h.id}
        loading={list.isLoading}
        error={list.error}
        onRetry={() => void list.refetch()}
        columns={columns}
        meta={list.meta}
        onPageChange={onPage}
        empty={
          <EmptyState icon={<BookMarked />} title={view === "open" ? "No open reservations" : "No reservations yet"} />
        }
      />
      <ReserveDrawer
        open={reserving}
        onClose={() => setReserving(false)}
        kids={forFamily ? kids : []}
        defaultBorrower={who || undefined}
      />
    </>
  );
}
