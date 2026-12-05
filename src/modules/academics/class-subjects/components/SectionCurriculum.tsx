/* AC-03 + AC-04, the Curriculum tab of Academics › Setup › Curriculum: a class, then one of its
   sections, with each subject the section is taught, its teacher and classes a week */
import { useState } from "react";
import { BookOpen, Plus, Repeat, Settings2, Trash2, UserMinus } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useApiList, useApiMutation } from "@/common/hooks";
import { Badge, Button, Card, DataTable, EmptyState, PersonCell, useConfirm, useToast } from "@/common/ui";
import { ClassSectionPicker } from "../../shared/components/ClassSectionPicker";
import type { ClassSectionPick } from "../../shared/hooks/useClassSectionPick";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import { sectionTitle } from "../../shared/utils/sectionTitle";
import {
  removeSectionSubject,
  useSectionSubjects,
  type SectionSubject
} from "../../section-subjects/api/sectionSubjects";
import {
  TEACHER_ASSIGNMENTS_PATH,
  teacherName,
  type TeacherAssignment
} from "../../teacher-assignments/api/teacherAssignments";
import { AssignTeacherDialog } from "../../teacher-assignments/components/AssignTeacherDialog";
import { type AssignDialogState } from "../../teacher-assignments/components/ByTeacher";
import { useRemoveAssignment } from "../../teacher-assignments/hooks/useRemoveAssignment";
import { removeClassSubject, useClassSubjects, type ClassSubject } from "../api/classSubjects";
import { CURRICULUM_INVALIDATE as INVALIDATE } from "../utils/invalidate";
import { AddSubjectDialog } from "./AddSubjectDialog";
import { ClassSubjectDialog } from "./ClassSubjectDialog";
import { RowActionsMenu, type RowAction } from "./RowActionsMenu";
import "./classSubjects.css";

type Row = { subject: SectionSubject; classSubject?: ClassSubject; assignment?: TeacherAssignment };

export function SectionCurriculum({
  pick,
  onPick
}: {
  pick: ClassSectionPick;
  onPick: (classId: string, sectionId: string) => void;
}) {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { selected: year, readOnly } = useAcademicYear();
  const { byId } = useSectionOptions();
  const { sectionId, classId } = pick;
  const section = byId.get(sectionId);
  const label = section ? sectionTitle(section) : "this section";
  const className = pick.className ?? "the class";
  const yearName = year?.yearName ?? "this year";

  const seesTeachers = can("academics.teacherAssignments.read");
  const subjects = useSectionSubjects(sectionId || null);
  const classSubjects = useClassSubjects(can("academics.classSubjects.read") ? classId : null);
  const assignments = useApiList<TeacherAssignment>(
    TEACHER_ASSIGNMENTS_PATH,
    { sectionId, limit: 100 },
    { enabled: !!sectionId && seesTeachers }
  );

  const [assign, setAssign] = useState<AssignDialogState | null>(null);
  const [adding, setAdding] = useState(false);
  const [settings, setSettings] = useState<ClassSubject | null>(null);
  const askRemoveTeacher = useRemoveAssignment();
  const takeOff = useApiMutation(removeSectionSubject, { invalidate: INVALIDATE });
  const removeFromClass = useApiMutation(removeClassSubject, { invalidate: INVALIDATE });

  /* Assigning needs the teacher list, which only ADMIN, PRINCIPAL and STAFF can read */
  const canAssign = can("academics.teacherAssignments.create") && can("users.teachers.read") && !readOnly;
  const canRemoveTeacher = can("academics.teacherAssignments.remove") && !readOnly;
  const canAdd = can("academics.sectionSubjects.create") && !readOnly;
  const canTakeOff = can("academics.sectionSubjects.remove") && !readOnly;
  const canEditClass = can("academics.classSubjects.update") && !readOnly;
  const canRemoveFromClass = can("academics.classSubjects.remove") && !readOnly;

  const rows: Row[] | undefined =
    subjects.rows && (!seesTeachers || assignments.rows)
      ? subjects.rows.map(s => ({
          subject: s,
          classSubject: classSubjects.rows?.find(c => c.subjectId === s.subjectId),
          assignment: assignments.rows?.find(a => a.subjectId === s.subjectId)
        }))
      : undefined;
  const taken = (assignments.rows ?? []).map(a => `${a.sectionId}:${a.subjectId}`);
  const weekly = (rows ?? []).reduce((n, r) => n + (r.subject.weeklyNoOfClasses ?? 0), 0);
  const unassigned = rows?.filter(r => !r.assignment).length ?? 0;
  const summary = rows
    ? [
        `${rows.length} subject${rows.length === 1 ? "" : "s"}`,
        `${weekly} classes a week`,
        seesTeachers &&
          rows.length > 0 &&
          (unassigned ? `${unassigned} without a teacher` : "every subject has a teacher")
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  const askTakeOff = async (r: Row) => {
    const name = r.subject.subject.subjectName;
    const ok = await confirm({
      title: `Take ${name} off ${label}?`,
      message: `${label} stops having ${name} in ${yearName}${r.classSubject && !r.classSubject.isOptional ? "; the class's other sections keep it" : ""}. Its timetable lessons and teacher assignment for it may need changing too.`,
      confirmLabel: "Take it off"
    });
    if (ok)
      takeOff.mutate(r.subject.id, {
        onSuccess: () => toast.success(`${name} taken off ${label}`),
        onError: err => toast.error(err)
      });
  };

  const askRemoveFromClass = async (row: ClassSubject) => {
    const taught = row.sections.filter(s => s.sectionSubjectId).map(s => s.sectionName);
    const ok = await confirm({
      title: `Remove ${row.subject.subjectName} from ${className}?`,
      message: `It is taken off every section of ${className}${taught.length ? ` (${taught.join(", ")})` : ""} for ${yearName}. Their timetable lessons and teacher assignments for it may need changing too.`,
      confirmLabel: "Remove from class"
    });
    if (ok)
      removeFromClass.mutate(row.id, {
        onSuccess: res => toast.success(res.message),
        onError: err => toast.error(err)
      });
  };

  const menuFor = (r: Row) => {
    const a = r.assignment;
    const items = [
      a &&
        canAssign &&
        canRemoveTeacher && {
          key: "change",
          icon: <Repeat />,
          label: "Change teacher",
          run: () => setAssign({ change: a })
        },
      a &&
        canRemoveTeacher && {
          key: "unassign",
          icon: <UserMinus />,
          label: "Remove teacher",
          run: () => void askRemoveTeacher(a)
        },
      r.classSubject &&
        canEditClass && {
          key: "settings",
          icon: <Settings2 />,
          label: `Settings for ${className}`,
          run: () => setSettings(r.classSubject!)
        },
      canTakeOff && {
        key: "takeoff",
        icon: <Trash2 />,
        label: `Take off ${section?.sectionName ? `section ${section.sectionName}` : "this section"}`,
        danger: true,
        run: () => void askTakeOff(r)
      },
      r.classSubject &&
        canRemoveFromClass && {
          key: "class",
          icon: <Trash2 />,
          label: `Remove from ${className}`,
          danger: true,
          run: () => void askRemoveFromClass(r.classSubject!)
        }
    ].filter(Boolean) as RowAction[];
    return <RowActionsMenu subjectName={r.subject.subject.subjectName} items={items} />;
  };

  return (
    <Card flush>
      <div className="filter-bar">
        <ClassSectionPicker pick={pick} onPick={onPick} />
        {/* Reserved: the summary arriving doesn't move the bar */}
        <span className="small muted" style={{ alignSelf: "center", minHeight: 20 }}>
          {summary}
        </span>
        {sectionId && canAdd && (
          <div style={{ marginLeft: "auto" }}>
            <Button variant="primary" icon={<Plus />} onClick={() => setAdding(true)}>
              Add subject
            </Button>
          </div>
        )}
      </div>
      {!sectionId ? (
        pick.classId && !pick.isLoading ? (
          <EmptyState
            icon={<BookOpen />}
            title={`${className} has no sections in ${yearName}`}
            message="Add them on Classes & sections first."
          />
        ) : (
          <EmptyState
            icon={<BookOpen />}
            title="Pick a class"
            message="Then a section: its subjects, who teaches each one and how many classes a week appear here."
          />
        )
      ) : (
        <DataTable
          rows={rows}
          rowKey={r => r.subject.id}
          loading={subjects.isLoading || (seesTeachers && assignments.isLoading)}
          error={subjects.error ?? assignments.error}
          onRetry={() => {
            void subjects.refetch();
            void assignments.refetch();
          }}
          empty={
            <EmptyState
              icon={<BookOpen />}
              title={`No subjects in ${label} yet`}
              message="Add the subjects this section is taught, then who teaches each one."
              actions={
                canAdd && (
                  <Button variant="primary" icon={<Plus />} onClick={() => setAdding(true)}>
                    Add subject
                  </Button>
                )
              }
            />
          }
          columns={[
            {
              key: "subject",
              header: "Subject",
              render: r => (
                <div>
                  <span className="class-subject-name">
                    <strong style={{ fontWeight: 550 }}>{r.subject.subject.subjectName}</strong>
                    {r.classSubject?.isOptional && <Badge tone="info">Optional</Badge>}
                  </span>
                  {r.subject.description && <div className="small muted">{r.subject.description}</div>}
                </div>
              )
            },
            {
              key: "code",
              header: "Code",
              width: 110,
              render: r => <span className="mono">{r.classSubject?.code ?? r.subject.subject.subjectCode}</span>
            },
            ...(seesTeachers
              ? [
                  {
                    key: "teacher",
                    header: "Teacher",
                    render: (r: Row) =>
                      r.assignment ? (
                        <PersonCell name={teacherName(r.assignment.teacher)} sub={r.assignment.teacher.employeeCode} />
                      ) : canAssign ? (
                        <Button
                          size="sm"
                          icon={<Plus />}
                          onClick={() => setAssign({ sectionId, subjectId: r.subject.subjectId, taken })}
                        >
                          Assign
                        </Button>
                      ) : (
                        <Badge tone="warning">Unassigned</Badge>
                      )
                  }
                ]
              : []),
            {
              key: "weekly",
              header: "A week",
              align: "right" as const,
              width: 90,
              render: r => r.subject.weeklyNoOfClasses ?? <span className="muted">—</span>
            },
            { key: "actions", header: "", align: "right" as const, width: 56, render: menuFor }
          ]}
        />
      )}
      {assign && <AssignTeacherDialog {...assign} onClose={() => setAssign(null)} />}
      {settings && <ClassSubjectDialog row={settings} className={className} onClose={() => setSettings(null)} />}
      {adding && section && (
        <AddSubjectDialog
          sectionId={sectionId}
          classId={classId}
          label={label}
          className={className}
          inSection={(subjects.rows ?? []).map(s => s.subjectId)}
          classSubjects={classSubjects.rows ?? []}
          canAssign={canAssign}
          onClose={() => setAdding(false)}
        />
      )}
    </Card>
  );
}
