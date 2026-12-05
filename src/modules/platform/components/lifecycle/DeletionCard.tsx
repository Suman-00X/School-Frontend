import { useState } from "react";
import { Trash2, Undo2 } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Alert, Button, Card, Checkbox, Dialog, TextInput, Textarea, useConfirm, useToast } from "@/common/ui";
import { formatDate, formatDateTime } from "@/common/utils/format";
import {
  useCancelDeletion,
  useExports,
  useRequestDeletion,
  type SchoolDetail,
  type SchoolExport
} from "../../api/schools";

/* An export made since the suspension: what deleting the school needs */
const usableExport = (school: SchoolDetail, exports: SchoolExport[] | undefined) =>
  exports?.find(
    e => e.status === "READY" && school.suspendedAt && new Date(e.createdAt) >= new Date(school.suspendedAt)
  ) ?? null;

/* Delete the school after a grace period (typed code, an export first or a reason), or cancel the deletion */
export function DeletionCard({ school }: { school: SchoolDetail }) {
  const exports = useExports(school.id);
  const request = useRequestDeletion(school.id);
  const cancel = useCancelDeletion(school.id);
  const confirm = useConfirm();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [override, setOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const exported = usableExport(school, exports.data);
  const suspended = school.status === "SUSPENDED";
  const ready = typed.trim().toUpperCase() === school.code && (exported || (override && overrideReason.trim()));

  const close = () => {
    setOpen(false);
    setTyped("");
    setReason("");
    setOverride(false);
    setOverrideReason("");
  };

  const doCancel = async () => {
    const ok = await confirm({
      title: "Cancel the deletion?",
      message: `${school.name} stays suspended, with all its data.`,
      confirmLabel: "Cancel deletion",
      tone: "primary"
    });
    if (ok)
      cancel.mutate(undefined, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) });
  };

  return (
    <Card title="Delete school">
      <div className="stack-sm">
        {school.deletion ? (
          <>
            <p>
              Due on <strong>{formatDate(school.deletion.dueAt)}</strong>.{" "}
              {school.deletion.exportOverridden ? "Confirmed without an export." : "An export was made first."}
            </p>
            <div>
              <Button icon={<Undo2 size={15} />} loading={cancel.isPending} onClick={() => void doCancel()}>
                Cancel deletion
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="muted">
              {suspended
                ? "Removes the school's databases, files and records for good after a grace period. Export it first."
                : "Suspend the school first. Then export it, and delete it."}
            </p>
            <div>
              <Button variant="danger" icon={<Trash2 size={15} />} disabled={!suspended} onClick={() => setOpen(true)}>
                Delete school…
              </Button>
            </div>
          </>
        )}
      </div>
      <Dialog
        open={open}
        onClose={close}
        title={`Delete ${school.name}?`}
        footerStatus={request.error ? errorMessage(request.error) : null}
        footer={
          <>
            <Button onClick={close}>Keep the school</Button>
            <Button
              variant="danger"
              loading={request.isPending}
              disabled={!ready}
              onClick={() =>
                request.mutate(
                  {
                    confirmCode: typed.trim(),
                    ...(reason.trim() && { reason: reason.trim() }),
                    ...(!exported && { overrideExport: true, overrideReason: overrideReason.trim() })
                  },
                  {
                    onSuccess: res => {
                      toast.success(res.message);
                      close();
                    }
                  }
                )
              }
            >
              Delete after the grace period
            </Button>
          </>
        }
      >
        <div className="stack-sm">
          <p>
            After a grace period the school's databases, uploaded files and every record (consents included) are removed
            and cannot be brought back. Only its code, name and dates are kept. Until then you can cancel.
          </p>
          {exported ? (
            <Alert tone="success">Exported on {formatDateTime(exported.createdAt)}, after it was suspended.</Alert>
          ) : (
            <Alert tone="warning" title="Not exported since it was suspended">
              Export it first (Data export), or delete it without an export and say why.
            </Alert>
          )}
          {!exported && (
            <>
              <Checkbox
                label="Delete without an export"
                checked={override}
                onChange={e => setOverride(e.target.checked)}
              />
              {override && (
                <Textarea
                  label="Why there is no export"
                  required
                  rows={2}
                  maxLength={500}
                  value={overrideReason}
                  onChange={e => setOverrideReason(e.target.value)}
                />
              )}
            </>
          )}
          <Textarea
            label="Reason (optional)"
            rows={2}
            maxLength={500}
            value={reason}
            onChange={e => setReason(e.target.value)}
          />
          <TextInput
            label={
              <>
                Type <span className="mono">{school.code}</span> to confirm
              </>
            }
            autoComplete="off"
            spellCheck={false}
            className="mono"
            value={typed}
            onChange={e => setTyped(e.target.value)}
          />
        </div>
      </Dialog>
    </Card>
  );
}
