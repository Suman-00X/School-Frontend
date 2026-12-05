import { ClipboardList } from "lucide-react";
import { EmptyState, GridEditor } from "@/common/ui";
import { STATUS_CHOICES, type RegisterDay } from "../../api/attendance";
import { studentName } from "../../utils/studentName";
import { AttendanceBadge } from "../Percent";

/* Read-only: students × the day's registers, and the day status the registers make */
export function WholeDay({ day }: { day: RegisterDay }) {
  const regs = day.registers.filter(r => !r.free);
  if (!regs.length)
    return (
      <EmptyState
        icon={<ClipboardList />}
        title="No registers expected"
        message="Nothing is timetabled for this section on this day."
      />
    );
  if (!day.students.length) return <EmptyState title="No students in this section" />;
  return (
    <GridEditor
      aria-label="Whole day"
      rowHeader="Student"
      rows={day.students.map(s => ({
        id: s.studentId,
        label: studentName(s),
        sub: s.rollNumber ? `Roll ${s.rollNumber}` : undefined
      }))}
      columns={regs.map(r => ({
        key: r.key,
        label: r.kind === "PERIOD" ? `P${r.periodNumber}` : r.label,
        title: r.label
      }))}
      choices={STATUS_CHOICES}
      mode="codes"
      value={(rowId, col) => day.students.find(s => s.studentId === rowId)?.marks?.[col] ?? null}
      extraColumns={[
        {
          key: "day",
          header: "Day",
          render: row => <AttendanceBadge status={day.students.find(s => s.studentId === row.id)?.status} />
        }
      ]}
    />
  );
}
