import { useState } from "react";
import { Lock, Send } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Button, Card, FormActions, Textarea, useToast } from "@/common/ui";
import { MAX_REPLY_FILES } from "../api/helpdesk";
import { FilePicker } from "./TicketFiles";
import "./helpdesk.css";

type Mode = "REPLY" | "NOTE";

/* The reply box under the conversation. Handlers switch between a reply (the raiser sees it)
   and an internal note (handlers only). Files are uploaded one by one onto the reply once it
   is sent: send() returns the new reply's id. */
export function ReplyBox({
  allowInternal,
  internalOnly,
  disabledReason,
  send,
  upload,
  placeholder = "Write your reply…"
}: {
  allowInternal?: boolean;
  /* A closed ticket takes internal notes only */
  internalOnly?: boolean;
  /* Shown instead of the box when replying isn't possible (the box keeps its place) */
  disabledReason?: string | null;
  send: (body: string, internal: boolean) => Promise<string | undefined>;
  upload: (messageId: string, file: File) => Promise<unknown>;
  placeholder?: string;
}) {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>("REPLY");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const note = allowInternal && (internalOnly || mode === "NOTE");

  const submit = async () => {
    if (!body.trim()) return setError(note ? "Write the note first." : "Write your reply first.");
    setError(null);
    setBusy(true);
    try {
      const messageId = await send(body.trim(), !!note);
      let failed = 0;
      if (messageId) {
        for (const file of files) {
          try {
            await upload(messageId, file);
          } catch (e) {
            failed++;
            toast.error(`${file.name}: ${errorMessage(e)}`);
          }
        }
      }
      if (!failed) setFiles([]);
      setBody("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="stack">
        {allowInternal && (
          <div className="hd-segmented" role="radiogroup" aria-label="Reply or internal note">
            <button
              type="button"
              role="radio"
              aria-checked={!note}
              disabled={internalOnly}
              title={internalOnly ? "The ticket is closed: only internal notes can be added" : undefined}
              onClick={() => setMode("REPLY")}
            >
              Reply to raiser
            </button>
            <button type="button" role="radio" aria-checked={!!note} onClick={() => setMode("NOTE")}>
              <Lock size={12} /> Internal note
            </button>
          </div>
        )}
        <Textarea
          aria-label={note ? "Internal note" : "Reply"}
          rows={4}
          maxLength={5000}
          placeholder={disabledReason ?? (note ? "Only handlers see this note…" : placeholder)}
          value={body}
          disabled={!!disabledReason || busy}
          hint={
            note
              ? "Handlers and managers only; never shown to the raiser"
              : body.length > 4500
                ? `${5000 - body.length} characters left`
                : undefined
          }
          onChange={e => {
            setBody(e.target.value);
            setError(null);
          }}
        />
        {!disabledReason && <FilePicker files={files} onChange={setFiles} max={MAX_REPLY_FILES} onReject={setError} />}
        <FormActions error={error}>
          <Button
            variant="primary"
            icon={note ? <Lock /> : <Send />}
            loading={busy}
            disabled={!!disabledReason}
            onClick={() => void submit()}
          >
            {note ? "Add note" : "Send reply"}
          </Button>
        </FormActions>
      </div>
    </Card>
  );
}
