import { useState, type FormEvent } from "react";
import { Lock, Trash2 } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Button, Card, Textarea, useConfirm, useToast } from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import { BEHAVIOUR_PATH, addNote, personName, removeNote, type RemarkDetail } from "../api/behaviour";

/* The staff's private thread on an entry (AC-18 drawer): never shown to the student or the
   parents, whatever the entry's own visibility */
export function StaffNotes({ remark }: { remark: RemarkDetail }) {
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const toast = useToast();
  const confirm = useConfirm();
  const [body, setBody] = useState("");
  const add = useApiMutation(addNote, { invalidate: [BEHAVIOUR_PATH] });
  const remove = useApiMutation(removeNote, { invalidate: [BEHAVIOUR_PATH] });
  const canWrite = can("academics.behaviourRemarks.record") && !readOnly;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    add.mutate(
      { remarkId: remark.id, body: body.trim() },
      {
        onSuccess: res => {
          toast.success(res.message);
          setBody("");
        },
        onError: err => toast.error(err)
      }
    );
  };

  const drop = async (noteId: string) => {
    if (
      await confirm({
        title: "Remove this note?",
        message: "Other staff won't see it any more.",
        confirmLabel: "Remove"
      })
    )
      remove.mutate(
        { remarkId: remark.id, noteId },
        { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) }
      );
  };

  return (
    <Card
      title={
        <span className="row" style={{ gap: 6 }}>
          <Lock size={16} /> Staff notes
        </span>
      }
      subtitle="Private to the school's staff; the family never sees them"
    >
      <div className="stack">
        {remark.notes.length ? (
          <ul className="bh-thread">
            {remark.notes.map(n => (
              <li key={n.id}>
                <div className="bh-thread-head small muted">
                  <span>
                    <strong style={{ color: "var(--text)" }}>{personName(n.writer)}</strong> ·{" "}
                    {formatDateTime(n.createdAt)}
                  </span>
                  {n.canRemove && !readOnly && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 />}
                      aria-label="Remove note"
                      onClick={() => void drop(n.id)}
                    />
                  )}
                </div>
                <p className="bh-remark">{n.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="small muted">No notes yet.</p>
        )}
        {canWrite && (
          <form className="stack-sm" onSubmit={submit}>
            <Textarea
              label="Add a note"
              rows={2}
              maxLength={2000}
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="What you found out, who you spoke to…"
            />
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <Button type="submit" disabled={!body.trim()} loading={add.isPending}>
                Add note
              </Button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}
