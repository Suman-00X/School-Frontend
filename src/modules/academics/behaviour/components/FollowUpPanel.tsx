import { useState, type FormEvent } from "react";
import { Check, ListChecks, Plus, RotateCcw, X } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiMutation, useForm } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  FormActions,
  Select,
  Switch,
  TextInput,
  Textarea,
  useConfirm,
  useToast
} from "@/common/ui";
import { formatDate, formatDateTime } from "@/common/utils/format";
import {
  ACTION_TYPES,
  BEHAVIOUR_PATH,
  FOLLOW_UPS_PATH,
  FOLLOW_UP_STATUS_OF,
  addFollowUp,
  personName,
  updateFollowUp,
  useAssignees,
  type FollowUp,
  type RemarkDetail
} from "../api/behaviour";

const INVALIDATE = [BEHAVIOUR_PATH, FOLLOW_UPS_PATH];

/* The entry's follow-up actions (AC-18 drawer): who does what by when, and how it went.
   Shared ones are shown to the family without the note or the outcome. */
export function FollowUpPanel({ remark }: { remark: RemarkDetail }) {
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const [adding, setAdding] = useState(false);
  const canAdd = can("academics.behaviourFollowUps.manage") && !readOnly;
  return (
    <Card
      title="Follow-ups"
      subtitle="Calls, meetings, counselling or detention set for this entry"
      actions={
        canAdd &&
        !adding && (
          <Button size="sm" icon={<Plus />} onClick={() => setAdding(true)}>
            Add a follow-up
          </Button>
        )
      }
    >
      <div className="stack">
        {adding && <FollowUpForm remark={remark} onDone={() => setAdding(false)} />}
        {remark.followUps.length ? (
          <ul className="bh-thread">
            {remark.followUps.map(f => (
              <FollowUpItem key={f.id} followUp={f} readOnly={readOnly} />
            ))}
          </ul>
        ) : (
          !adding && <p className="small muted">No follow-ups yet.</p>
        )}
      </div>
    </Card>
  );
}

function FollowUpItem({ followUp: f, readOnly }: { followUp: FollowUp; readOnly: boolean }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [completing, setCompleting] = useState(false);
  const [outcome, setOutcome] = useState("");
  const save = useApiMutation(updateFollowUp, { invalidate: INVALIDATE });
  const status = FOLLOW_UP_STATUS_OF[f.status];
  const act = (body: Omit<Parameters<typeof updateFollowUp>[0], "id">, after?: () => void) =>
    save.mutate(
      { id: f.id, ...body },
      {
        onSuccess: res => {
          toast.success(res.message);
          after?.();
        },
        onError: err => toast.error(err)
      }
    );
  const cancel = async () => {
    if (
      await confirm({
        title: "Cancel this follow-up?",
        message: `${f.actionType} won't be done. You can reopen it later.`,
        confirmLabel: "Cancel follow-up"
      })
    )
      act({ status: "CANCELLED" });
  };
  const changeable = f.canChange && !readOnly;

  return (
    <li>
      <div className="bh-thread-head">
        <div className="row" style={{ gap: 8, minWidth: 0 }}>
          <ListChecks size={16} />
          <strong>{f.actionType}</strong>
          <Badge tone={f.overdue ? "danger" : status.tone}>{f.overdue ? "Overdue" : status.label}</Badge>
          {f.sharedWithFamily && <Badge tone="info">Shared with family</Badge>}
        </div>
        {changeable && !completing && (
          <div className="row" style={{ gap: 4, flexShrink: 0 }}>
            {f.status === "OPEN" ? (
              <>
                <Button size="sm" icon={<Check />} onClick={() => setCompleting(true)}>
                  Mark done
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<X />}
                  onClick={() => void cancel()}
                  loading={save.isPending && save.variables?.status === "CANCELLED"}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                icon={<RotateCcw />}
                onClick={() => act({ status: "OPEN" })}
                loading={save.isPending}
              >
                Reopen
              </Button>
            )}
          </div>
        )}
      </div>
      <div className="small muted">
        {personName(f.assignee)}
        {f.dueDate ? ` · due ${formatDate(f.dueDate)}` : " · no due date"}
        {f.creator && f.creator.id !== f.assignedTo ? ` · set by ${personName(f.creator)}` : ""}
      </div>
      {f.note && <p className="bh-remark small">{f.note}</p>}
      {f.status !== "OPEN" && f.completedAt && (
        <div className="small muted">
          {f.status === "DONE" ? "Done" : "Cancelled"} {formatDateTime(f.completedAt)} by {personName(f.completer)}
        </div>
      )}
      {f.outcome && (
        <p className="bh-action small">
          <span className="muted">Outcome (staff only): </span>
          {f.outcome}
        </p>
      )}
      {completing && (
        <form
          className="stack-sm"
          onSubmit={e => {
            e.preventDefault();
            act({ status: "DONE", ...(outcome.trim() && { outcome: outcome.trim() }) }, () => setCompleting(false));
          }}
        >
          <Textarea
            label="Outcome"
            rows={2}
            maxLength={2000}
            value={outcome}
            onChange={e => setOutcome(e.target.value)}
            placeholder="Optional: how it went (staff only)"
          />
          <FormActions>
            <Button onClick={() => setCompleting(false)}>Back</Button>
            <Button variant="primary" type="submit" loading={save.isPending}>
              Mark done
            </Button>
          </FormActions>
        </form>
      )}
    </li>
  );
}

type Values = { actionType: string; assignedTo: string; dueDate: string; note: string; sharedWithFamily: boolean };

function FollowUpForm({ remark, onDone }: { remark: RemarkDetail; onDone: () => void }) {
  const toast = useToast();
  const userId = useAuth().session?.user.id;
  const assignees = useAssignees();
  const form = useForm<Values>({
    actionType: "",
    assignedTo: userId ?? "",
    dueDate: "",
    note: "",
    sharedWithFamily: false
  });
  const { values } = form;
  const add = useApiMutation(addFollowUp, { invalidate: INVALIDATE });
  const options = (assignees.data ?? []).map(p => ({
    value: p.id,
    label: personName(p),
    description: p.id === userId ? "You" : undefined
  }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.setFormError(null);
    if (!values.actionType.trim()) return form.setErrors({ actionType: "Pick or type the action" });
    add.mutate(
      {
        remarkId: remark.id,
        actionType: values.actionType.trim(),
        sharedWithFamily: values.sharedWithFamily,
        ...(values.assignedTo && { assignedTo: values.assignedTo }),
        ...(values.dueDate && { dueDate: values.dueDate }),
        ...(values.note.trim() && { note: values.note.trim() })
      },
      {
        onSuccess: res => {
          toast.success(res.message);
          onDone();
        },
        onError: err => form.setServerErrors(err)
      }
    );
  };

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <div className="form-grid">
        <Select
          label="Action"
          required
          creatable
          {...form.text("actionType")}
          options={ACTION_TYPES}
          placeholder="Pick or type an action"
        />
        <Select
          label="Assigned to"
          {...form.text("assignedTo")}
          options={options}
          placeholder={assignees.isLoading ? "Loading staff…" : "Me"}
        />
        <TextInput label="Due by" type="date" min={remark.occurredOn} {...form.text("dueDate")} />
      </div>
      <Textarea
        label="Note"
        rows={2}
        maxLength={1000}
        {...form.text("note")}
        placeholder="Optional: what to do or ask (staff only)"
      />
      <Switch
        label={
          remark.staffOnly
            ? "This entry is staff-only, so the follow-up can't be shared"
            : "Share with the family (they see the action, due date and status, not the note or the outcome)"
        }
        checked={values.sharedWithFamily}
        disabled={remark.staffOnly}
        onChange={v => form.set("sharedWithFamily", v)}
      />
      <FormActions error={form.formError}>
        <Button onClick={onDone}>Cancel</Button>
        <Button variant="primary" type="submit" loading={add.isPending}>
          Add follow-up
        </Button>
      </FormActions>
    </form>
  );
}
