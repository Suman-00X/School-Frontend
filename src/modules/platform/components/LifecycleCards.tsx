import { useState } from "react";
import { Ban, Download, FileArchive, Hash, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Alert, Badge, Button, Card, Checkbox, Dialog, EmptyState, StatusBadge, TextInput, Textarea, useConfirm, useToast } from "@/common/ui";
import { formatBytes, formatDate, formatDateTime } from "@/common/utils/format";
import {
  exportDownloadLink,
  useCancelDeletion,
  useExports,
  useRecode,
  useRequestDeletion,
  useRequestExport,
  useResume,
  useSuspend,
  type SchoolDetail,
  type SchoolExport
} from "../api/schools";

/* A school's life (AUD-038): suspend and resume, export, delete (typed code, export first,
   grace period) and re-code. Every action is in the audit trail. */

/* An export made since the suspension: what deleting the school needs */
const usableExport = (school: SchoolDetail, exports: SchoolExport[] | undefined) =>
  exports?.find(e => e.status === "READY" && school.suspendedAt && new Date(e.createdAt) >= new Date(school.suspendedAt)) ?? null;

/* At the top of the page: the school is suspended, or due to be deleted */
export function LifecycleBanner({ school }: { school: SchoolDetail }) {
  if (school.deletion)
    return (
      <Alert tone="danger" title={`To be deleted on ${formatDate(school.deletion.dueAt)}`}>
        Confirmed by {school.deletion.requestedBy} on {formatDateTime(school.deletion.requestedAt)}. Until then the deletion can be cancelled below; after
        it, the school's databases, files and records are removed for good.
      </Alert>
    );
  if (school.status === "SUSPENDED")
    return (
      <Alert tone="warning" title={`Suspended${school.suspendedAt ? ` since ${formatDateTime(school.suspendedAt)}` : ""}`}>
        Its users are told "This school's access is suspended — contact your school office." Nothing is deleted.
        {school.suspensionReason && <> Reason: {school.suspensionReason}</>}
      </Alert>
    );
  return null;
}

export function SuspensionCard({ school }: { school: SchoolDetail }) {
  const suspend = useSuspend(school.id);
  const resume = useResume(school.id);
  const confirm = useConfirm();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const active = school.status === "ACTIVE";

  const doResume = async () => {
    const ok = await confirm({
      title: `Resume ${school.name}?`,
      message: "Everyone in the school can sign in again (people signed in before the suspension sign in again).",
      confirmLabel: "Resume school",
      tone: "primary"
    });
    if (ok) resume.mutate(undefined, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) });
  };

  return (
    <Card title="Access">
      <div className="stack-sm">
        <p className="muted">
          {active
            ? "Suspend the school to stop everyone signing in, end every session and pause its background work, without losing data."
            : "The school is suspended: nobody can sign in, and its background work waits."}
        </p>
        <div>
          {active ? (
            <Button variant="danger" icon={<Ban size={15} />} onClick={() => setOpen(true)}>
              Suspend school
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={<RotateCcw size={15} />}
              loading={resume.isPending}
              disabled={!!school.deletion}
              title={school.deletion ? "Cancel the deletion first" : undefined}
              onClick={() => void doResume()}
            >
              Resume school
            </Button>
          )}
        </div>
      </div>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Suspend ${school.name}?`}
        footerStatus={suspend.error ? errorMessage(suspend.error) : null}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              loading={suspend.isPending}
              disabled={!reason.trim()}
              onClick={() =>
                suspend.mutate(reason.trim(), {
                  onSuccess: res => {
                    toast.success(res.message);
                    setOpen(false);
                    setReason("");
                  }
                })
              }
            >
              Suspend school
            </Button>
          </>
        }
      >
        <div className="stack-sm">
          <p>
            Everyone in the school is signed out and told "This school's access is suspended — contact your school office." Its records are kept and its
            background work waits until you resume it.
          </p>
          <Textarea
            label="Reason"
            required
            rows={3}
            maxLength={500}
            value={reason}
            onChange={e => setReason(e.target.value)}
            hint="For the platform's records and the audit trail. The school's users see only the message above."
          />
        </div>
      </Dialog>
    </Card>
  );
}

const exportTone = { READY: "success", FAILED: "danger", EXPIRED: "neutral", QUEUED: "info", RUNNING: "info" } as const;

export function ExportsCard({ school }: { school: SchoolDetail }) {
  const exports = useExports(school.id);
  const request = useRequestExport(school.id);
  const toast = useToast();
  const [fetching, setFetching] = useState<string | null>(null);
  const busy = exports.data?.some(e => e.status === "QUEUED" || e.status === "RUNNING");

  const download = async (item: SchoolExport) => {
    setFetching(item.id);
    try {
      const link = await exportDownloadLink(school.id, item.id);
      window.location.assign(link.url);
    } catch (err) {
      toast.error(err);
    } finally {
      setFetching(null);
    }
  };

  return (
    <Card
      title="Data export"
      subtitle="Every table as CSV, every collection as JSON lines and every uploaded file, with a manifest, in one archive. Download links last a few minutes."
      actions={
        <Button
          size="sm"
          icon={<FileArchive size={14} />}
          loading={request.isPending}
          disabled={busy}
          onClick={() => request.mutate(undefined, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) })}
        >
          Export now
        </Button>
      }
    >
      {exports.error ? (
        <Alert tone="danger">{errorMessage(exports.error)}</Alert>
      ) : !exports.data?.length ? (
        <EmptyState title="No exports yet" message="Export a school before deleting it, or when it asks for its data." />
      ) : (
        <div>
          {exports.data.slice(0, 5).map(item => (
            <div key={item.id} className="lifecycle-row">
              <span className="school-cell">
                <span className="inline-icon">
                  {formatDateTime(item.createdAt)} <Badge tone={exportTone[item.status]}>{item.status === "READY" ? "Ready" : item.status.toLowerCase()}</Badge>
                </span>
                <span className="small muted">
                  {item.status === "READY" && item.contents
                    ? `${formatBytes(item.sizeBytes ?? 0)} · ${item.contents.tables} tables, ${item.contents.rows.toLocaleString()} rows, ${item.contents.files} files · until ${formatDate(item.expiresAt)}`
                    : item.status === "FAILED"
                      ? (item.error ?? "The export failed")
                      : `Asked by ${item.requestedBy}`}
                </span>
              </span>
              {item.status === "READY" && (
                <Button size="sm" variant="ghost" icon={<Download size={14} />} loading={fetching === item.id} onClick={() => void download(item)}>
                  Download
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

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
    if (ok) cancel.mutate(undefined, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) });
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
            After a grace period the school's databases, uploaded files and every record (consents included) are removed and cannot be brought back. Only
            its code, name and dates are kept. Until then you can cancel.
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
              <Checkbox label="Delete without an export" checked={override} onChange={e => setOverride(e.target.checked)} />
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
          <Textarea label="Reason (optional)" rows={2} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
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

export function CodeCard({ school }: { school: SchoolDetail }) {
  const recode = useRecode(school.id);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const next = code.trim().toUpperCase();
  const valid = /^[A-Z0-9-]{2,20}$/.test(next) && next !== school.code;
  const close = () => {
    setOpen(false);
    setCode("");
    setTyped("");
  };

  return (
    <Card
      title="School code"
      actions={
        <Button size="sm" variant="ghost" icon={<Hash size={14} />} onClick={() => setOpen(true)}>
          Change
        </Button>
      }
    >
      <div className="stack-sm">
        <div className="inline-icon">
          <span className="mono">{school.code}</span> <StatusBadge status={school.status} />
        </div>
        {school.formerCodes.length > 0 && (
          <p className="small muted">
            Former codes, still accepted at sign-in: <span className="mono">{school.formerCodes.join(", ")}</span>
          </p>
        )}
      </div>
      <Dialog
        open={open}
        onClose={close}
        title="Change the school code"
        footerStatus={recode.error ? errorMessage(recode.error) : null}
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              loading={recode.isPending}
              disabled={!valid || typed.trim().toUpperCase() !== school.code}
              onClick={() =>
                recode.mutate(
                  { code: next, confirmCode: typed.trim() },
                  {
                    onSuccess: res => {
                      toast.success(res.message);
                      close();
                    }
                  }
                )
              }
            >
              Change code
            </Button>
          </>
        }
      >
        <div className="stack-sm">
          <p>
            People sign in and links name the school with the new code. <span className="mono">{school.code}</span> keeps working as a former code and is never
            given to another school.
          </p>
          <TextInput
            label="New code"
            autoComplete="off"
            spellCheck={false}
            className="mono"
            maxLength={20}
            value={code}
            onChange={e => setCode(e.target.value)}
            error={code && !valid ? "2-20 letters, digits or dashes, different from the current code" : undefined}
          />
          <TextInput
            label={
              <>
                Type the current code, <span className="mono">{school.code}</span>, to confirm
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
