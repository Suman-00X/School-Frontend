import { useState } from "react";
import { createPortal } from "react-dom";
import { Printer, Ticket } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import {
  Alert,
  Button,
  Checkbox,
  DataTable,
  Dialog,
  MenuItem,
  roleLabel,
  useConfirm,
  useToast,
  type ButtonProps
} from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { hasPasswordSkip, issueSlips, SLIP_BATCH_MAX, type Slip, type SlipBatch } from "../api/slips";
import "./slips.css";

/* "Print first sign-in slips" for students and parents (AUD-013), one account or the rows
   selected in a list. Hidden without auth.slips.issue. The codes come back once: the sheet says
   so, prints through the browser, and asks before it is closed. menuItem: an item of a
   <Menu keepMounted> instead of a button. */
export function SlipsButton({
  userIds,
  label,
  onDone,
  menuItem,
  ...buttonProps
}: {
  userIds: string[];
  label?: string;
  onDone?: () => void;
  menuItem?: boolean;
} & Omit<ButtonProps, "onClick">) {
  const { can } = useAuth();
  const toast = useToast();
  const [batch, setBatch] = useState<SlipBatch | null>(null);
  /* Slips issue usernames: the account pages and lists show them */
  const issue = useApiMutation(({ ids, reissue }: { ids: string[]; reissue: boolean }) => issueSlips(ids, reissue), {
    invalidate: ["/users", "/auth/sign-in-methods"]
  });
  if (!can("auth.slips.issue")) return null;

  const run = async () => {
    try {
      const res = await issue.mutateAsync({ ids: userIds.slice(0, SLIP_BATCH_MAX), reissue: false });
      setBatch(res.data);
    } catch (e) {
      toast.error(e);
    }
  };

  const many = userIds.length > 1;
  const text =
    label ?? (many ? `Print ${Math.min(userIds.length, SLIP_BATCH_MAX)} sign-in slips` : "Print first sign-in slip");
  return (
    <>
      {menuItem ? (
        <MenuItem icon={<Ticket />} disabled={issue.isPending || !userIds.length} onClick={() => void run()}>
          {text}
        </MenuItem>
      ) : (
        <Button
          icon={<Ticket />}
          loading={issue.isPending && !batch}
          disabled={!userIds.length}
          title={
            userIds.length > SLIP_BATCH_MAX
              ? `At most ${SLIP_BATCH_MAX} at a time: the first ${SLIP_BATCH_MAX} are issued`
              : undefined
          }
          onClick={() => void run()}
          {...buttonProps}
        >
          {text}
        </Button>
      )}
      {batch && (
        <SlipSheet
          batch={batch}
          reissuing={issue.isPending}
          onReissue={async ids => {
            try {
              const res = await issue.mutateAsync({ ids, reissue: true });
              /* The new slips join the sheet; what is still skipped replaces the old skipped list */
              setBatch(
                b =>
                  b && {
                    ...b,
                    slips: [...b.slips, ...res.data.slips],
                    skipped: [...b.skipped.filter(s => !ids.includes(s.userId)), ...res.data.skipped]
                  }
              );
            } catch (e) {
              toast.error(e);
            }
          }}
          onClose={() => {
            setBatch(null);
            /* Only now: a list clears its selection, which would unmount this button and its sheet */
            onDone?.();
          }}
        />
      )}
    </>
  );
}

function SlipCard({ slip, batch }: { slip: Slip; batch: SlipBatch }) {
  const school = [batch.school.name, batch.school.code && `(${batch.school.code})`].filter(Boolean).join(" ");
  return (
    <div className="slip">
      <div className="slip-school">{school || "School portal"}</div>
      <div className="small muted">First sign-in slip</div>
      <div className="slip-person">
        {slip.name} <span className="small muted">· {roleLabel(slip.role)}</span>
      </div>
      <div className="slip-row">
        <span>Open</span>
        <span className="mono">{batch.signInUrl}</span>
      </div>
      <div className="slip-row">
        <span>Username</span>
        <strong className="mono">{slip.username}</strong>
      </div>
      <div className="slip-row">
        <span>One-time code</span>
      </div>
      <div className="slip-code">{slip.code}</div>
      <div className="slip-row">
        <span>Valid until</span>
        <span>{formatDate(slip.expiresAt)}</span>
      </div>
      <ol className="slip-steps">
        <li>Open the address above and enter the username and the code.</li>
        <li>Choose your own password. The code then stops working.</li>
      </ol>
    </div>
  );
}

function SlipSheet({
  batch,
  reissuing,
  onReissue,
  onClose
}: {
  batch: SlipBatch;
  reissuing: boolean;
  onReissue: (userIds: string[]) => Promise<void>;
  onClose: () => void;
}) {
  const confirm = useConfirm();
  const [printed, setPrinted] = useState(false);
  const [replace, setReplace] = useState(false);
  const withPassword = batch.skipped.filter(hasPasswordSkip);
  const count = batch.slips.length;

  const close = async () => {
    if (count && !printed) {
      const ok = await confirm({
        title: "Close without printing?",
        message: "The codes can't be shown again. To hand one out later, print a new slip: it replaces this one.",
        confirmLabel: "Close"
      });
      if (!ok) return;
    }
    onClose();
  };

  const print = () => {
    setPrinted(true);
    window.print();
  };

  return (
    <>
      <Dialog
        open
        wide
        dirty={false}
        onClose={() => void close()}
        title={count === 1 ? "First sign-in slip" : `${count} first sign-in slips`}
        footer={
          <>
            <Button onClick={() => void close()}>Close</Button>
            <Button variant="primary" icon={<Printer />} disabled={!count} onClick={print}>
              Print
            </Button>
          </>
        }
      >
        <div className="stack">
          {count > 0 && (
            <Alert tone="warning" title="Print the slips now">
              The codes are shown only this once. Each works once, until its date; issuing a new slip for the same
              person replaces it.
            </Alert>
          )}
          {count > 0 ? (
            <div className="slip-grid">
              {batch.slips.map(s => (
                <SlipCard key={s.userId} slip={s} batch={batch} />
              ))}
            </div>
          ) : (
            <p className="muted">No slip was issued.</p>
          )}
          {batch.skipped.length > 0 && (
            <div className="stack-sm">
              <strong className="small">Not issued ({batch.skipped.length})</strong>
              <DataTable
                rows={batch.skipped}
                rowKey={s => s.userId}
                columns={[
                  { key: "name", header: "Person", primary: true },
                  { key: "reason", header: "Reason" }
                ]}
              />
              {withPassword.length > 0 && (
                <div className="row" style={{ gap: 12 }}>
                  <Checkbox
                    checked={replace}
                    onChange={e => setReplace(e.target.checked)}
                    label={`Issue anyway for the ${withPassword.length === 1 ? "account" : `${withPassword.length} accounts`} with a password (replaces the password when used)`}
                  />
                  <Button
                    size="sm"
                    disabled={!replace}
                    loading={reissuing}
                    onClick={() => void onReissue(withPassword.map(s => s.userId)).then(() => setReplace(false))}
                  >
                    Issue
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </Dialog>
      {/* What the printer gets: the slips alone (slips.css hides everything else on paper) */}
      {count > 0 &&
        createPortal(
          <div className="slip-print" aria-hidden>
            <div className="slip-grid">
              {batch.slips.map(s => (
                <SlipCard key={s.userId} slip={s} batch={batch} />
              ))}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
