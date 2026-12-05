import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { useApiGet } from "@/common/hooks";
import { Card, DataTable, EmptyState, Kpi, Select, TextInput, type Column } from "@/common/ui";
import { formatDate, todayIso } from "@/common/utils/format";
import { MODE_TEXT, type SectionSummary } from "../../api/attendance";
import { useSectionParam } from "../../hooks/useSectionParam";
import { studentName } from "../../utils/studentName";
import { Percent } from "../Percent";
import { StudentAttendanceDrawer } from "../StudentAttendanceDrawer";

/* Totals per student over a date range, with each student's days in a drawer */
export function SummaryTab() {
  const { sectionId, sections, search, set } = useSectionParam();
  const from = search.get("from") ?? "";
  const to = search.get("to") ?? "";
  const summary = useApiGet<SectionSummary>(sectionId ? "/academics/attendance/summary" : null, {
    sectionId,
    from,
    to
  });
  const [student, setStudent] = useState<{ studentId: string; name: string; rollNumber: string | null } | null>(null);
  const s = summary.data;
  const periodWise = s?.basis === "PERIODS";

  type Row = SectionSummary["students"][number];
  const subjectNames = periodWise
    ? [
        ...new Map(
          (s?.students ?? []).flatMap(st => st.subjects ?? []).map(x => [x.subjectId, x.name ?? "Subject"])
        ).entries()
      ]
    : [];
  const columns: Column<Row>[] = [
    { key: "rollNumber", header: "Roll", width: 90, render: r => <span className="mono">{r.rollNumber ?? "—"}</span> },
    { key: "name", primary: true, header: "Student", render: r => <strong>{studentName(r)}</strong> },
    {
      key: "percentage",
      header: periodWise ? "Periods attended" : "Attendance",
      render: r => <Percent value={r.percentage} bar />
    },
    {
      key: "days",
      header: "Days",
      align: "right",
      render: r => (
        <span className="nowrap">
          {r.attendedDays} / {r.countableDays}
        </span>
      )
    },
    { key: "absent", header: "Absent", align: "right", render: r => r.counts.ABSENT },
    { key: "late", header: "Late", align: "right", render: r => r.counts.LATE },
    {
      key: "unmarked",
      header: "Not marked",
      align: "right",
      render: r => (r.unmarked ? <span className="muted">{r.unmarked}</span> : 0)
    },
    ...subjectNames.map(([id, name]) => ({
      key: `s-${id}`,
      header: name,
      align: "right" as const,
      render: (r: Row) => <Percent value={r.subjects?.find(x => x.subjectId === id)?.percentage} />
    }))
  ];

  return (
    <div className="stack">
      <Card flush>
        <div className="reg-bar">
          <Select
            label="Section"
            className="select-sm"
            value={sectionId}
            required
            onChange={e => set({ sectionId: e.target.value })}
            options={sections.options}
            placeholder={sections.isLoading ? "Loading sections…" : "Pick a section"}
          />
          <TextInput
            label="From"
            type="date"
            className="input-sm"
            value={from}
            max={to || todayIso()}
            onChange={e => set({ from: e.target.value })}
            error={undefined}
          />
          <TextInput
            label="To"
            type="date"
            className="input-sm"
            value={to}
            min={from}
            max={todayIso()}
            onChange={e => set({ to: e.target.value })}
            error={undefined}
          />
          <span className="small muted" style={{ alignSelf: "center", marginLeft: "auto" }}>
            {s ? `${formatDate(s.from)} – ${formatDate(s.to)}` : "Year start to today unless you pick dates"}
          </span>
        </div>
      </Card>
      <div className="kpis">
        <Kpi label="Working days" value={s ? s.workingDays : "–"} hint="School days in the range" />
        <Kpi
          label="Average attendance"
          value={s ? <Percent value={s.averagePercentage} /> : "–"}
          hint={periodWise ? "By periods attended" : "By days"}
        />
        <Kpi
          label="Mode"
          value={
            <span style={{ fontSize: 15 }}>
              {s ? (s.modes.length === 1 ? MODE_TEXT[s.modes[0]!.mode] : `${s.modes.length} modes`) : "–"}
            </span>
          }
          hint={
            s && s.modes.length > 1
              ? s.modes.map(m => `${MODE_TEXT[m.mode]} ${formatDate(m.from)}–${formatDate(m.to)}`).join("; ")
              : periodWise
                ? `A day counts as present from ${s?.periodPresenceThreshold}% of its periods`
                : "From the attendance policy"
          }
        />
      </div>
      <Card flush>
        {sectionId ? (
          <DataTable
            rows={s?.students}
            rowKey={r => r.studentId}
            loading={summary.isLoading}
            error={summary.error}
            onRetry={() => void summary.refetch()}
            onRowClick={r => setStudent({ studentId: r.studentId, name: studentName(r), rollNumber: r.rollNumber })}
            columns={columns}
            empty={<EmptyState title="No students in this section" />}
          />
        ) : (
          <EmptyState
            icon={<ClipboardList />}
            title="Pick a section"
            message="Each student's attendance over the range appears here."
          />
        )}
      </Card>
      <StudentAttendanceDrawer
        student={student}
        from={from || undefined}
        to={to || undefined}
        onClose={() => setStudent(null)}
      />
    </div>
  );
}
