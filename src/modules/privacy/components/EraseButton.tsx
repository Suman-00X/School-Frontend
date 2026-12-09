import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eraser } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  Field,
  MenuItem,
  Select,
  SkeletonBlock,
  TextInput,
  useToast
} from "@/common/ui";
import {
  ERASURE_REASONS,
  eraseSubject,
  useErasurePreview,
  type ErasureInput,
  type ErasureSubjectType
} from "../api/privacy";

/* AUD-016: erase a person's data (ADMIN). Not the same as disabling sign-in (the account) or
   leaving the school (the enrolment): what goes, what the law makes the school keep, and what
   stops it now come from the server's preview; the administrator types ERASE. menuItem: the
   last item of a <Menu keepMounted>, set apart by a line. */
export function EraseButton({
  subjectType,
  subjectId,
  name,
  backTo,
  menuItem
}: {
  subjectType: ErasureSubjectType;
  subjectId: string;
  name: string;
  backTo: string;
  menuItem?: boolean;
}) {
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  if (!can("privacy.erasures.erase") || !subjectId) return null;
  return (
    <>
      {menuItem ? (
        <>
          <div className="menu-sep" role="separator" />
          <MenuItem danger icon={<Eraser />} onClick={() => setOpen(true)}>
            Erase data
          </MenuItem>
        </>
      ) : (
        <Button variant="danger" icon={<Eraser />} onClick={() => setOpen(true)}>
          Erase data
        </Button>
      )}
      {open && (
        <EraseDialog
          subjectType={subjectType}
          subjectId={subjectId}
          name={name}
          backTo={backTo}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function EraseDialog({
  subjectType,
  subjectId,
  name,
  backTo,
  onClose
}: {
  subjectType: ErasureSubjectType;
  subjectId: string;
  name: string;
  backTo: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const navigate = useNavigate();
  const preview = useErasurePreview(subjectType, subjectId, true);
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [includeParents, setIncludeParents] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const erase = useApiMutation(eraseSubject, { invalidate: ["/users", "/privacy", "/files"] });
  const p = preview.data;

  const submit = () => {
    if (!reason) return setError("Choose why the data is erased.");
    if (typed !== "ERASE") return setError("Type ERASE to confirm.");
    setError(null);
    erase.mutate(
      {
        subjectType,
        subjectId,
        reason: reason as ErasureInput["reason"],
        ...(reference.trim() && { reference: reference.trim() }),
        includeParents,
        confirm: "ERASE"
      },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
          navigate(backTo);
        },
        onError: e => setError(e instanceof Error ? e.message : "The erasure failed.")
      }
    );
  };

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={`Erase ${name}'s data`}
      footerStatus={error}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="danger"
            loading={erase.isPending}
            disabled={!p?.canErase || p.alreadyErased}
            onClick={submit}
          >
            Erase for good
          </Button>
        </>
      }
    >
      {!p ? (
        <SkeletonBlock lines={6} />
      ) : (
        <div className="stack">
          <Alert tone="warning" title="This cannot be undone">
            Erasing is not the same as disabling sign-in (the account) or marking a student as left (the enrolment). It
            removes or overwrites the person's data everywhere in the school's records and files. Backups age out on
            their own schedule.
          </Alert>
          {p.alreadyErased && <Alert tone="info">This person's data was already erased.</Alert>}
          {p.blockers.length > 0 && (
            <Alert tone="danger" title="Not yet">
              {p.blockers.map(b => (
                <p key={b}>{b}</p>
              ))}
            </Alert>
          )}
          <div>
            <h3>What goes</h3>
            <ul>
              {p.erases.map(e => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            <h3>What the school keeps</h3>
            <ul>
              {p.keeps.map(k => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </div>
          {p.parentsErasedWith.length > 0 && (
            <Checkbox
              checked={includeParents}
              onChange={e => setIncludeParents(e.target.checked)}
              label={`Also erase ${p.parentsErasedWith.map(x => `${x.name} (${x.relation.toLowerCase()})`).join(", ")}: no other child at the school`}
            />
          )}
          <Select
            label="Why"
            required
            value={reason}
            placeholder="Choose a reason"
            options={[...ERASURE_REASONS]}
            onChange={e => setReason(e.target.value)}
          />
          <Field label="Reference" hint="A ticket or letter number, never a description of the person">
            <TextInput value={reference} maxLength={60} onChange={e => setReference(e.target.value)} />
          </Field>
          <Field label="Type ERASE to confirm" required>
            <TextInput value={typed} autoComplete="off" onChange={e => setTyped(e.target.value)} />
          </Field>
        </div>
      )}
    </Dialog>
  );
}
