import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, KeyRound } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Button, Card, Dialog, TextInput, useToast } from "@/common/ui";
import type { RaiserApi } from "../api/helpdesk";
import { followUpCodeOf, isFollowUpCode, keepFollowUpCode } from "../api/followUp";

/* AUD-141: an anonymous ticket stores no raiser, so this device follows it by its code. Shown
   on the ticket to copy for another device. */
export function FollowUpCodeCard({ ticketId }: { ticketId: string }) {
  const [copied, setCopied] = useState(false);
  const code = followUpCodeOf(ticketId);
  if (!code) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      /* clipboard blocked: the code is on screen to select */
    }
  };
  return (
    <Card>
      <div className="stack-sm">
        <strong>Follow-up code</strong>
        <p className="small muted" style={{ margin: 0 }}>
          The school doesn't record who raised this ticket, so this device follows it with this code. To follow it on
          another device, add the code there under My tickets.
        </p>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <code className="mono" style={{ wordBreak: "break-all" }}>
            {code}
          </code>
          <Button size="sm" icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={() => void copy()}>
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* My tickets: add the code of an anonymous ticket raised on another device */
export function AddFollowUpCode({ rapi }: { rapi: RaiserApi }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOpen(false);
    setCode("");
    setError(null);
  };
  const add = async () => {
    const value = code.trim();
    if (!isFollowUpCode(value)) return setError("A follow-up code is 43 letters, digits, - and _");
    setBusy(true);
    try {
      const rows = await rapi.ticketsOfCode(value);
      /* Older anonymous tickets get a code in any list answer: keep those too */
      for (const row of rows) if (row.reporterToken) keepFollowUpCode(row.id, row.reporterToken);
      const opened = rows.filter(row => row.isAnonymous && !row.reporterToken && !followUpCodeOf(row.id));
      if (!opened.length) {
        setError(
          rows.some(row => followUpCodeOf(row.id) === value)
            ? "This device already follows that ticket"
            : "No ticket of yours has this code"
        );
        return;
      }
      for (const row of opened) keepFollowUpCode(row.id, value);
      await qc.invalidateQueries({
        predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(rapi.ticketsPath)
      });
      toast.success(`Ticket ${opened[0].ticketNumber} added to your tickets on this device`);
      close();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button size="sm" variant="ghost" icon={<KeyRound size={14} />} onClick={() => setOpen(true)}>
        Add a follow-up code
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title="Add a follow-up code"
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button variant="primary" loading={busy} onClick={() => void add()}>
              Add
            </Button>
          </>
        }
      >
        <TextInput
          label="Follow-up code"
          required
          autoComplete="off"
          spellCheck={false}
          value={code}
          error={error ?? undefined}
          hint="Shown on an anonymous ticket you raised on another device"
          onChange={e => {
            setCode(e.target.value);
            setError(null);
          }}
        />
      </Dialog>
    </>
  );
}
