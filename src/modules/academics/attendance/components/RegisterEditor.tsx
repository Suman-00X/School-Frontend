import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCheck, Coffee, Lock, MessageSquarePlus } from "lucide-react";
import { isApiError, isVersionConflict } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiMutation, useMediaQuery } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FooterStatus,
  GridEditor,
  roleLabel,
  Select,
  SkeletonBlock,
  TextInput,
  useToast,
  type GridRow,
  useUnsavedGuard
} from "@/common/ui";
import { formatDate, formatDateTime, plural } from "@/common/utils/format";
import {
  ATTENDANCE_INVALIDATE,
  recordAttendance,
  REGISTER_PATH,
  removeMark,
  STATUS_CHOICES,
  useLockRules,
  type AttendanceStatus,
  type RecordInput,
  type RecordResult,
  type RegisterDay,
  type RegisterKind
} from "../api/attendance";
import { SESSION_LABELS, useOnLeave, type OnLeave } from "../../student-leaves";
import { studentName } from "../utils/studentName";
import "./attendance.css";

type Mark = { status: AttendanceStatus | null; remarks: string };

/* A student's remark. On a phone (where the register rows are cards) an empty remark is a
   small "Add remark" button until tapped, so the list stays short. */
function RemarkInput({ value, onChange, compact }: { value: string; onChange: (v: string) => void; compact: boolean }) {
  const [open, setOpen] = useState(false);
  if (compact && !open && !value)
    return (
      <Button size="sm" variant="ghost" icon={<MessageSquarePlus />} onClick={() => setOpen(true)}>
        Add remark
      </Button>
    );
  return (
    <input
      className="input input-sm reg-remark"
      value={value}
      maxLength={300}
      placeholder={compact ? "Remark" : "Optional"}
      aria-label="Remark"
      autoFocus={compact && open}
      onChange={e => onChange(e.target.value)}
    />
  );
}

/* A full-day leave covers every register of the day; a half day, its own session */
const leaveCovers = (leave: OnLeave, kind: RegisterKind) => leave.session === "FULL_DAY" || leave.session === kind;

/* Save a register: the marks set, then the saved marks cleared (each removed on its own;
   the register goes with its last mark) */
type SaveInput = { body: RecordInput; cleared: string[] };
const saveRegister = async ({ body, cleared }: SaveInput) => {
  const recorded = body.records.length ? await recordAttendance(body) : null;
  let registerRemoved = false;
  for (const studentId of cleared) {
    const res = await removeMark({
      sectionId: body.sectionId,
      date: body.date,
      kind: body.kind,
      ...(body.kind === "PERIOD" && { periodNumber: body.periodNumber }),
      studentId,
      ...(body.overrideReason && { overrideReason: body.overrideReason })
    });
    registerRemoved = res.data.registerRemoved;
  }
  const removed = cleared.length ? `${plural(cleared.length, "mark")} removed` : "";
  const message = registerRemoved
    ? "Every mark was removed: the register is no longer taken"
    : [recorded?.message, removed].filter(Boolean).join("; ");
  return { data: { recorded: recorded?.data ?? null, removed: cleared.length, registerRemoved }, message };
};

/* AC-09 one register: the section's students with one-tap statuses (keyboard: P A L H E),
   a remark each, "Mark all present", and Save. Clearing a saved mark (tap it again, or
   Delete) removes it on save. Locked registers are read-only, except for the policy's
   override roles, who must give a reason. Period registers carry the subject taught (the
   timetable's unless a substitute taught another). Students with leave their parents
   asked for show it; "Mark all present" marks those on approved leave excused. */
export function RegisterEditor({
  sectionId,
  date,
  kind,
  periodNumber = 0,
  title,
  canRecord,
  subjects,
  defaultSubjectId,
  onSaved
}: {
  sectionId: string;
  date: string;
  kind: RegisterKind;
  periodNumber?: number;
  title: string;
  /* The person may take this register (permission and teaching scope) */
  canRecord: boolean;
  /* Subject choices for a period register */
  subjects?: { id: string; subjectName: string }[];
  /* The subject timetabled then */
  defaultSubjectId?: string | null;
  onSaved?: () => void;
}) {
  const toast = useToast();
  const { session, can } = useAuth();
  const lock = useLockRules();
  /* Phones: the grid shows one card per student (GridEditor.css), the save bar stays in view */
  const phone = useMediaQuery("(max-width: 600px)");
  const query = { sectionId, date, kind, ...(kind === "PERIOD" && { periodNumber }) };
  const reg = useApiGet<RegisterDay>(REGISTER_PATH, query);
  const leaves = useOnLeave(sectionId, date, can("academics.studentLeaves.read"));
  const save = useApiMutation<SaveInput, { recorded: RecordResult | null; removed: number; registerRemoved: boolean }>(
    saveRegister,
    {
      invalidate: [...ATTENDANCE_INVALIDATE, "/academics/attendance/cover"]
    }
  );
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [dirty, setDirty] = useState(false);
  /* Another day, section, tab or page would drop the marks: ask first */
  useUnsavedGuard(dirty);
  const [subjectId, setSubjectId] = useState(defaultSubjectId ?? "");
  const [note, setNote] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  /* Someone else saved the register while it was open here (409 VERSION_CONFLICT) */
  const [conflict, setConflict] = useState(false);

  const data = reg.data;
  const registerId = `${sectionId}|${date}|${kind}|${periodNumber}`;

  /* Load the saved marks when a register opens, and on later loads unless there are unsaved changes
     (adjusted while rendering when the data or the register changes, not in an effect) */
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [seen, setSeen] = useState<{ data: RegisterDay | undefined; registerId: string } | null>(null);
  if (!seen || seen.data !== data || seen.registerId !== registerId) {
    setSeen({ data, registerId });
    if (data && !(loadedId === registerId && dirty)) {
      setLoadedId(registerId);
      setMarks(
        Object.fromEntries(data.students.map(s => [s.studentId, { status: s.status, remarks: s.remarks ?? "" }]))
      );
      setDirty(false);
      setRowErrors({});
      setError(null);
      setConflict(false);
    }
  }

  /* After a conflict: drop the marks set here and show the register as saved by the other person */
  const showSaved = () => {
    if (!data) return;
    setMarks(Object.fromEntries(data.students.map(s => [s.studentId, { status: s.status, remarks: s.remarks ?? "" }])));
    setDirty(false);
    setRowErrors({});
    setError(null);
    setConflict(false);
  };

  /* Another register (or its timetabled subject changed): start the subject, note and reason afresh */
  const [seenFor, setSeenFor] = useState({ registerId, defaultSubjectId });
  if (seenFor.registerId !== registerId || seenFor.defaultSubjectId !== defaultSubjectId) {
    setSeenFor({ registerId, defaultSubjectId });
    setSubjectId(defaultSubjectId ?? "");
    setNote("");
    setOverrideReason("");
  }

  const students = useMemo(() => data?.students ?? [], [data]);
  const sessionKind = kind === "FORENOON" || kind === "AFTERNOON";
  const locked = !!data?.locked;
  const editable = canRecord && !data?.free && (!locked || lock.canOverride);
  const marked = students.filter(s => marks[s.studentId]?.status).length;
  /* Saved marks cleared here: removed on save */
  const cleared = students.filter(s => s.status && !marks[s.studentId]?.status).map(s => s.studentId);

  const set = (studentId: string, status: string | null) => {
    setMarks(m => ({
      ...m,
      [studentId]: { status: status as AttendanceStatus | null, remarks: m[studentId]?.remarks ?? "" }
    }));
    setDirty(true);
    setRowErrors(e => (e[studentId] ? Object.fromEntries(Object.entries(e).filter(([k]) => k !== studentId)) : e));
  };
  const setRemark = (studentId: string, remarks: string) => {
    setMarks(m => ({ ...m, [studentId]: { status: m[studentId]?.status ?? null, remarks } }));
    setDirty(true);
  };
  const leaveOf = useMemo(
    () => new Map((leaves.data ?? []).filter(l => leaveCovers(l, kind)).map(l => [l.studentId, l])),
    [leaves.data, kind]
  );
  const markRestPresent = () => {
    setMarks(m =>
      Object.fromEntries(
        students.map(s => {
          const own = m[s.studentId];
          if (own?.status) return [s.studentId, own];
          const excused = leaveOf.get(s.studentId)?.status === "APPROVED";
          return [
            s.studentId,
            { status: excused ? "EXCUSED" : "PRESENT", remarks: own?.remarks || (excused ? "On approved leave" : "") }
          ];
        })
      )
    );
    setDirty(true);
  };

  const submit = () => {
    setError(null);
    if (!marked && !cleared.length) return setError("Mark at least one student.");
    if (locked && !overrideReason.trim()) return setError("This register is locked: give the reason for the change.");
    const body: RecordInput = {
      sectionId,
      date,
      kind,
      /* As opened (or reloaded): refused if someone else saved the register meanwhile */
      version: data?.version ?? null,
      records: students
        .filter(s => marks[s.studentId]?.status)
        .map(s => ({
          studentId: s.studentId,
          status: marks[s.studentId]!.status!,
          ...(marks[s.studentId]!.remarks.trim() && { remarks: marks[s.studentId]!.remarks.trim() })
        }))
    };
    if (kind === "PERIOD") {
      body.periodNumber = periodNumber;
      /* Always sent when known: a retake keeps a substitute's own subject */
      if (subjectId) body.subjectId = subjectId;
      else if (!defaultSubjectId) return setError("Pick the subject taught.");
    }
    if (note.trim()) body.remarks = note.trim();
    if (locked) body.overrideReason = overrideReason.trim();
    save.mutate(
      { body, cleared },
      {
        onSuccess: res => {
          toast.success(res.message);
          const unmarked = res.data.recorded?.summary.unmarked ?? 0;
          if (unmarked > 0 && !res.data.registerRemoved)
            toast.warning(`${plural(unmarked, "student")} not marked in this register.`);
          setDirty(false);
          onSaved?.();
        },
        onError: err => {
          /* Some changes may have been saved before the failure: show what is stored now */
          void reg.refetch();
          if (isApiError(err) && err.isValidation) {
            /* records.3.status → that student's row */
            const byRow: Record<string, string> = {};
            const rest: string[] = [];
            const sent = body.records;
            for (const d of err.details) {
              const m = /^records\.(\d+)\./.exec(d.field);
              const row = m ? sent[Number(m[1])] : undefined;
              if (row) byRow[row.studentId] ??= d.message;
              else rest.push(d.field ? `${d.field} ${d.message}` : d.message);
            }
            setRowErrors(byRow);
            setError(rest.join("; ") || "Some rows need a look.");
          } else if (isVersionConflict(err)) {
            /* The register was reloaded above; the marks set here stay on screen */
            setConflict(true);
            setError(
              `${err.message.replace(/ Reload it.*$/, "")} Your marks are still on screen: save again to replace theirs, or show theirs.`
            );
          } else setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
        }
      }
    );
  };

  if (reg.error)
    return (
      <Card>
        <ErrorState error={reg.error} onRetry={() => void reg.refetch()} />
      </Card>
    );

  const status = !data ? (
    " "
  ) : data.free ? (
    <span>Free period</span>
  ) : (
    <span className="row" style={{ gap: 6 }}>
      {data.taken ? (
        <span>
          Taken {formatDateTime(data.takenAt)}
          {data.takenBy && data.takenBy === session?.user.id
            ? " by you"
            : data.takenByName
              ? ` by ${data.takenByName}`
              : ""}
        </span>
      ) : (
        <span>Not taken yet</span>
      )}
      {data.substitute && <Badge tone="info">Substitute</Badge>}
      {locked && (
        <Badge tone="warning">
          <Lock size={12} /> Locked after {formatDate(data.editableUntil)}
        </Badge>
      )}
      {data.lockOverride && (
        <Badge>
          Changed after lock{data.lockOverride.byName ? ` by ${data.lockOverride.byName}` : ""}:{" "}
          {data.lockOverride.reason}
        </Badge>
      )}
    </span>
  );

  const rows: GridRow[] = students.map(s => {
    const roll = s.rollNumber ? `Roll ${s.rollNumber}` : "No roll number";
    const leave = leaveOf.get(s.studentId);
    return {
      id: s.studentId,
      label: studentName(s),
      sub: leave ? (
        <span className="row" style={{ gap: 6 }}>
          {roll}
          <Badge tone={leave.status === "APPROVED" ? "info" : "warning"}>
            {leave.status === "APPROVED" ? "On leave" : "Leave requested"}
            {leave.session !== "FULL_DAY" && ` (${SESSION_LABELS[leave.session].toLowerCase()})`}
          </Badge>
        </span>
      ) : (
        roll
      ),
      error: rowErrors[s.studentId]
    };
  });

  return (
    <Card
      flush
      title={title}
      subtitle={status}
      actions={
        editable &&
        students.length > 0 && (
          <Button size="sm" icon={<CheckCheck />} onClick={markRestPresent} disabled={marked === students.length}>
            {marked ? "Mark the rest present" : "Mark all present"}
          </Button>
        )
      }
    >
      {!data ? (
        <div style={{ padding: 18 }}>
          <SkeletonBlock lines={6} />
        </div>
      ) : data.free ? (
        <EmptyState
          icon={<Coffee />}
          title="Free period"
          message={`${data.free.reason}${data.free.markedByName ? ` (marked by ${data.free.markedByName})` : ""}. A free period has no register and counts in nobody's attendance.`}
          actions={
            <Link to="/academics/attendance/cover?tab=free" className="btn btn-sm">
              See free periods
            </Link>
          }
        />
      ) : students.length === 0 ? (
        <EmptyState title="No students in this section" message="Students appear here once they are enrolled." />
      ) : (
        <div className="reg-body">
          <GridEditor
            aria-label={title}
            rows={rows}
            columns={[{ key: "status", label: "Status" }]}
            choices={STATUS_CHOICES}
            hiddenChoices={sessionKind ? ["HALF_DAY"] : []}
            value={rowId => marks[rowId]?.status ?? null}
            onChange={editable ? (rowId, _col, value) => set(rowId, value) : undefined}
            rowHeader="Student"
            /* A saved mark cleared here is removed on save */
            allowClear
            extraColumns={[
              {
                key: "remarks",
                header: "Remark",
                width: 220,
                /* The button or input says what it is */
                stackLabel: !editable,
                render: row =>
                  editable ? (
                    <RemarkInput
                      value={marks[row.id]?.remarks ?? ""}
                      onChange={v => setRemark(row.id, v)}
                      compact={phone}
                    />
                  ) : (
                    <span className="small muted">{marks[row.id]?.remarks || "—"}</span>
                  )
              }
            ]}
          />
          {editable && (
            <div className="reg-footer">
              <div className="reg-fields">
                {kind === "PERIOD" && (
                  <Select
                    label="Subject taught"
                    className="select-sm"
                    value={subjectId}
                    onChange={e => setSubjectId(e.target.value)}
                    options={(subjects ?? []).map(s => ({ value: s.id, label: s.subjectName }))}
                    placeholder="Pick the subject"
                    required={!defaultSubjectId}
                    hint={
                      defaultSubjectId
                        ? "From the timetable; change it if another subject was taught"
                        : "Nothing is timetabled then: pick the subject"
                    }
                    error={undefined}
                  />
                )}
                <TextInput
                  label="Note for this register"
                  className="input-sm"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  maxLength={500}
                  placeholder="Optional"
                  error={undefined}
                />
                {locked && (
                  <TextInput
                    label="Reason for change"
                    required
                    className="input-sm"
                    value={overrideReason}
                    onChange={e => setOverrideReason(e.target.value)}
                    maxLength={500}
                    placeholder="Why a locked register is changed"
                    hint={`Locked after ${formatDate(data.editableUntil)}`}
                    error={undefined}
                  />
                )}
              </div>
            </div>
          )}
          {editable && (
            /* Outside .reg-footer so that on a phone it can stick to the bottom of the screen
               while the whole register scrolls (attendance.css) */
            <div className="form-actions-bar reg-actions">
              <FooterStatus>{error}</FooterStatus>
              <div className="row">
                <span className="small muted nowrap">
                  {marked} of {students.length} marked
                  {cleared.length > 0 && ` · ${cleared.length} to remove`}
                </span>
                {conflict && (
                  <Button onClick={showSaved} disabled={save.isPending || reg.isFetching}>
                    Show their marks
                  </Button>
                )}
                <Button variant="primary" loading={save.isPending} onClick={submit} disabled={!dirty && data.taken}>
                  {data.taken ? "Save changes" : "Save register"}
                </Button>
              </div>
            </div>
          )}
          {!editable && canRecord && locked && (
            <div className="reg-note small muted">
              <Lock size={13} /> Locked after {formatDate(data.editableUntil)}. Only{" "}
              {lock.policy?.overrideRoles.map(roleLabel).join(" or ") || "an administrator"} can change it now.
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
