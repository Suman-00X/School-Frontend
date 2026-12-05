import { useMemo } from "react";
import { Link } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import { useApiGet, useListParams } from "@/common/hooks";
import {
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  PageIntro,
  Select,
  SkeletonBlock,
  StatTile,
  StatTiles,
  TextInput,
  type Column
} from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { StudentSelect } from "@/modules/users";
import { useMyTeaching } from "../../shared/api/teaching";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import { TRENDS_PATH, formatPoints, monthShort, type BehaviourTrends, type MonthPoint } from "../api/behaviour";
import { CategoryBars, MonthlyKindsChart, MonthlyPointsChart, SeverityBars } from "./BehaviourCharts";

type WatchRow = NonNullable<BehaviourTrends["studentsToWatch"]>["students"][number];

/* AC-18 › Trends: the year (or a range inside it) for the school, a class, a section or one
   student: entries per month by kind, net merit points, categories, severities, and the
   students whose concerns are rising. Teachers count what they may read. */
export function TrendsTab() {
  const teaching = useMyTeaching();
  const sections = useSectionOptions();
  const { params, setParam, setParams } = useListParams({
    classId: "",
    sectionId: "",
    studentId: "",
    from: "",
    to: ""
  });

  /* Classes of the sections the person may pick, in class order */
  const visibleSections = teaching.scoped ? sections.sections.filter(s => teaching.teaches(s.id)) : sections.sections;
  const classOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of visibleSections) if (s.class && !seen.has(s.classId)) seen.set(s.classId, s.class.className);
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [visibleSections]);
  const sectionOptions = sections.options.filter(o =>
    visibleSections.some(s => s.id === o.value && (!params.classId || s.classId === params.classId))
  );

  /* One scope at a time: the student, else the section, else the class */
  const query = {
    ...(params.studentId
      ? { studentId: params.studentId }
      : params.sectionId
        ? { sectionId: params.sectionId }
        : params.classId
          ? { classId: params.classId }
          : {}),
    ...(params.from && { from: params.from }),
    ...(params.to && { to: params.to })
  };
  const trends = useApiGet<BehaviourTrends>(TRENDS_PATH, query);
  const d = trends.data;

  const watchColumns: Column<WatchRow>[] = [
    {
      key: "student",
      header: "Student",
      render: s => (
        <div style={{ minWidth: 150 }}>
          <Link to={`/users/students/${s.studentId}?tab=behaviour`}>{s.name || "—"}</Link>
          <div className="small muted">{s.admissionNumber}</div>
        </div>
      )
    },
    { key: "section", header: "Section", render: s => <span className="nowrap">{s.sectionName ?? "—"}</span> },
    { key: "recent", header: "Last 30 days", align: "right", render: s => s.recent },
    { key: "previous", header: "30 days before", align: "right", render: s => s.previous },
    {
      key: "change",
      header: "Change",
      align: "right",
      render: s => (
        <strong className={s.change > 0 ? "bh-points is-down" : "muted"}>
          {s.change > 0 ? `+${s.change}` : s.change}
        </strong>
      )
    },
    { key: "last", header: "Latest", render: s => <span className="nowrap">{formatDate(s.lastOn)}</span> }
  ];

  const monthColumns: Column<MonthPoint>[] = [
    { key: "month", header: "Month", render: m => monthShort(m.month) },
    { key: "a", header: "Appreciation", align: "right", render: m => m.counts.APPRECIATION },
    { key: "n", header: "Notes", align: "right", render: m => m.counts.NOTE },
    { key: "c", header: "Concerns", align: "right", render: m => m.counts.CONCERN },
    { key: "i", header: "Incidents", align: "right", render: m => m.counts.INCIDENT },
    { key: "e", header: "Earned", align: "right", render: m => m.earned },
    { key: "l", header: "Lost", align: "right", render: m => m.lost },
    { key: "net", header: "Net points", align: "right", render: m => <strong>{formatPoints(m.net)}</strong> }
  ];

  const negative = d ? d.totals.counts.CONCERN + d.totals.counts.INCIDENT : 0;

  return (
    <div className="stack">
      <PageIntro>
        {teaching.scoped
          ? "Behaviour in your sections and what you wrote, month by month."
          : "Behaviour across the school, month by month."}{" "}
        Pick a class, a section or a student to narrow it.
      </PageIntro>
      <Card flush>
        <div className="filter-bar">
          <Select
            label="Class"
            className="select-sm"
            value={params.classId}
            onChange={e => setParams({ classId: e.target.value, sectionId: "" })}
            options={classOptions}
            placeholder="All classes"
          />
          <Select
            label="Section"
            className="select-sm"
            value={params.sectionId}
            onChange={e => setParam("sectionId", e.target.value)}
            options={sectionOptions}
            placeholder="All sections"
          />
          <StudentSelect
            label="Student"
            className="select-sm"
            value={params.studentId}
            onChange={e => setParam("studentId", e.target.value)}
            placeholder="All students"
          />
          <TextInput
            label="From"
            type="date"
            className="input-sm"
            value={params.from}
            max={params.to || undefined}
            onChange={e => setParam("from", e.target.value)}
          />
          <TextInput
            label="To"
            type="date"
            className="input-sm"
            value={params.to}
            min={params.from || undefined}
            onChange={e => setParam("to", e.target.value)}
          />
        </div>
      </Card>
      {trends.error ? (
        <ErrorState error={trends.error} onRetry={() => void trends.refetch()} />
      ) : (
        <>
          <StatTiles>
            <StatTile
              label="Entries"
              loading={!d}
              value={d?.totals.total}
              hint={d && `${formatDate(d.from)} to ${formatDate(d.to)}`}
            />
            <StatTile
              label="Appreciation"
              loading={!d}
              value={d?.totals.counts.APPRECIATION}
              hint={d && `${d.totals.counts.NOTE} notes`}
            />
            <StatTile
              label="Concerns and incidents"
              loading={!d}
              value={negative}
              hint={d && `${d.totals.counts.INCIDENT} serious incident${d.totals.counts.INCIDENT === 1 ? "" : "s"}`}
            />
            <StatTile
              label="Net merit points"
              loading={!d}
              value={d && formatPoints(d.totals.points.net)}
              hint={d && `${d.totals.points.earned} earned · ${d.totals.points.lost} lost`}
              hintTone={d ? (d.totals.points.net >= 0 ? "good" : "bad") : undefined}
            />
          </StatTiles>
          {!d ? (
            <SkeletonBlock lines={8} />
          ) : (
            <>
              <div className="bh-trend-grid">
                <Card title="Entries per month">
                  <MonthlyKindsChart monthly={d.monthly} />
                </Card>
                <Card title="Net merit points per month" subtitle="Earned minus lost">
                  <MonthlyPointsChart monthly={d.monthly} height={244} />
                </Card>
                <Card title="By category">
                  <CategoryBars trends={d} />
                </Card>
                <Card title="Concerns and incidents by severity">
                  <SeverityBars trends={d} />
                </Card>
              </div>
              {d.studentsToWatch && (
                <Card
                  flush
                  title="Students to watch"
                  subtitle={`Most concerns and incidents in the ${d.studentsToWatch.days} days to ${formatDate(d.studentsToWatch.to)}, rising first`}
                >
                  <DataTable
                    rows={d.studentsToWatch.students}
                    rowKey={s => s.studentId}
                    columns={watchColumns}
                    empty={
                      <EmptyState
                        icon={<TrendingUp />}
                        title="No one to watch"
                        message="No concerns or incidents in the last 30 days."
                      />
                    }
                  />
                </Card>
              )}
              <Card flush title="Month by month">
                <DataTable rows={d.monthly} rowKey={m => m.month} columns={monthColumns} />
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
