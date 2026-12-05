import { useState } from "react";
import { errorMessage, isApiError } from "@/common/api";
import { useApiGet, useApiMutation } from "@/common/hooks";
import { Button, Dialog, Select, Textarea, useToast } from "@/common/ui";
import { CATEGORIES_PATH, type HelpdeskCategory } from "../../categories/api/categories";
import { STATUS_LABELS } from "../../shared/api/helpdesk";
import {
  QUEUE_PATH,
  setTicketStatus,
  transferTicket,
  type StaffTicket,
  type StaffTicketDetail,
  type TicketStatusChange
} from "../api/queue";

/* What each move asks for. The note is always shown to the raiser. An optional note's hint gets
   "Optional." in front where it is shown, so the hints here never say it. */
const MOVES: Record<
  TicketStatusChange["status"],
  { title: string; label: string; hint: string; required: boolean | "unlessResolved"; confirm: string }
> = {
  IN_PROGRESS: {
    title: "Mark in progress",
    label: "Note to the raiser",
    hint: "The raiser sees this",
    required: false,
    confirm: "Mark in progress"
  },
  ON_HOLD: {
    title: "Put on hold",
    label: "What you need from the raiser",
    hint: "The raiser is asked for this and replies on the ticket",
    required: true,
    confirm: "Put on hold"
  },
  RESOLVED: {
    title: "Resolve ticket",
    label: "Resolution",
    hint: "How it was resolved. The raiser sees this and can reopen within 7 days",
    required: true,
    confirm: "Resolve"
  },
  CLOSED: {
    title: "Close ticket",
    label: "Why it is closed",
    hint: "The raiser sees this",
    required: "unlessResolved",
    confirm: "Close ticket"
  }
};

/* HD-04 · Move a ticket on: in progress, on hold, resolved or closed. Keyed per move, so it starts empty. */
export function StatusDialog({
  ticket,
  status,
  onClose
}: {
  ticket: StaffTicket;
  status: TicketStatusChange["status"] | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const move = useApiMutation(setTicketStatus, { invalidate: [QUEUE_PATH] });
  const spec = status ? MOVES[status] : undefined;
  const required = spec?.required === true || (spec?.required === "unlessResolved" && ticket.status !== "RESOLVED");

  const submit = () => {
    if (!status) return;
    if (required && !note.trim()) return setError(`Write the ${spec?.label.toLowerCase()}`);
    setFormError(null);
    move.mutate(
      { id: ticket.id, status, note: note.trim() || undefined },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: err => {
          if (isApiError(err) && err.status === 409) {
            toast.error(err);
            onClose();
          } else if (isApiError(err) && err.isValidation) setError(err.fieldErrors().note ?? err.message);
          else setFormError(errorMessage(err));
        }
      }
    );
  };

  return (
    <Dialog
      open={!!status}
      onClose={onClose}
      /* Typed text is kept: a click outside or Escape asks before discarding it */
      dirty={!!note.trim()}
      title={spec ? `${spec.title}: ${ticket.ticketNumber}` : ""}
      footerStatus={formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={move.isPending} onClick={submit}>
            {spec?.confirm}
          </Button>
        </>
      }
    >
      {spec && (
        <div className="stack-sm">
          <p>
            From <strong>{STATUS_LABELS[ticket.status]}</strong> to <strong>{status && STATUS_LABELS[status]}</strong>.
          </p>
          <Textarea
            label={spec.label}
            required={required}
            rows={4}
            maxLength={5000}
            autoFocus
            value={note}
            error={error}
            hint={required ? spec.hint : `Optional. ${spec.hint}`}
            onChange={e => {
              setNote(e.target.value);
              setError(null);
            }}
          />
        </div>
      )}
    </Dialog>
  );
}

/* HD-04 · Transfer to another category: its handlers take over (the assignee stays only if they
   handle it too). The raiser sees the move; the note stays internal. */
export function TransferDialog({
  ticket,
  open,
  onClose,
  onMoved
}: {
  ticket: StaffTicket;
  open: boolean;
  onClose: () => void;
  onMoved: (moved: StaffTicketDetail) => void;
}) {
  const toast = useToast();
  const categories = useApiGet<HelpdeskCategory[]>(open ? CATEGORIES_PATH : null);
  const [categoryId, setCategoryId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const transfer = useApiMutation(transferTicket, { invalidate: [QUEUE_PATH] });
  const options = (categories.data ?? [])
    .filter(c => c.isEnabled && c.id !== ticket.categoryId)
    .map(c => ({ value: c.id, label: c.name, description: c.description ?? undefined }));

  const submit = () => {
    if (!categoryId) return setError("Choose the category");
    setFormError(null);
    transfer.mutate(
      { id: ticket.id, categoryId, note: note.trim() || undefined },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
          onMoved(res.data);
        },
        onError: err => setFormError(errorMessage(err))
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dirty={!!note.trim() || !!categoryId}
      title={`Transfer ${ticket.ticketNumber}`}
      footerStatus={formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={transfer.isPending} onClick={submit}>
            Transfer
          </Button>
        </>
      }
    >
      <div className="stack-sm">
        <p>
          Now in <strong>{ticket.category?.name}</strong>. Its new category's handlers are told.
        </p>
        <Select
          label="Move to"
          required
          placeholder="Choose a category"
          options={options}
          value={categoryId}
          error={error}
          onChange={e => {
            setCategoryId(e.target.value);
            setError(null);
          }}
        />
        <Textarea
          label="Note for the new handlers"
          rows={3}
          maxLength={2000}
          value={note}
          hint="Optional. Kept as an internal note"
          onChange={e => setNote(e.target.value)}
        />
      </div>
    </Dialog>
  );
}
