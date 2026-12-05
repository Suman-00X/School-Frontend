import { useState } from "react";
import { Save } from "lucide-react";
import { errorMessage, isApiError } from "@/common/api";
import { useApiMutation } from "@/common/hooks";
import { Alert, Button, Dialog, TextInput, Textarea, useToast } from "@/common/ui";
import {
  FORMATS_PATH,
  saveFormat,
  type FormatDraft,
  type FormatType,
  type FormatVersion
} from "../../api/certificates";

/* Save the draft as the format's next version, with a name and what changed */
export function SaveDialog({
  open,
  onClose,
  type,
  draft,
  base,
  openedFrom,
  onSaved
}: {
  open: boolean;
  onClose: () => void;
  type: FormatType;
  draft: FormatDraft;
  base: FormatVersion;
  openedFrom: number | null;
  onSaved: (saved: FormatVersion) => void;
}) {
  const toast = useToast();
  const [note, setNote] = useState("");
  const [name, setName] = useState(draft.name);
  /* Opening the dialog starts from the draft's name (and the version it was opened from);
     done while rendering, when any of them changes */
  const [shownFor, setShownFor] = useState({ open: false, openedFrom, name: draft.name });
  if (shownFor.open !== open || shownFor.openedFrom !== openedFrom || shownFor.name !== draft.name) {
    setShownFor({ open, openedFrom, name: draft.name });
    if (open) {
      setNote(openedFrom !== null ? `From version ${openedFrom}` : "");
      setName(draft.name);
    }
  }

  const save = useApiMutation(saveFormat, {
    invalidate: [FORMATS_PATH],
    onSuccess: res => {
      toast.success(res.message);
      onSaved(res.data);
    }
  });
  const conflict = isApiError(save.error) && save.error.status === 409;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Save version ${base.version + 1}`}
      footerStatus={save.error && !conflict ? errorMessage(save.error) : null}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon={<Save />}
            loading={save.isPending}
            disabled={conflict || !name.trim()}
            onClick={() =>
              save.mutate({
                type,
                ...draft,
                name: name.trim(),
                note: note.trim() || undefined,
                baseVersion: base.version
              })
            }
          >
            Save
          </Button>
        </>
      }
    >
      <div className="stack">
        {conflict && (
          <Alert tone="warning" title="Someone saved this format meanwhile">
            {errorMessage(save.error)}. Copy your changes, then discard to load the newest version.
          </Alert>
        )}
        <TextInput
          label="Name"
          required
          maxLength={100}
          value={name}
          onChange={e => setName(e.target.value)}
          hint={
            type === "REPORT_CARD"
              ? "Shown in the version history"
              : "Shown in the version history and on issued certificates' details"
          }
        />
        <Textarea
          label="What changed"
          rows={2}
          maxLength={300}
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="For example: new principal's name, bigger logo"
        />
        <p className="small muted">
          {type === "REPORT_CARD"
            ? "Report cards print with this version from now on. A published report card keeps the version that was in use when it was published."
            : "New certificates use this version from now on. Certificates already issued keep the version they were issued with."}
        </p>
      </div>
    </Dialog>
  );
}
