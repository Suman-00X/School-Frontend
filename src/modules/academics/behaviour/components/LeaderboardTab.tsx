import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";
import { useApiGet, useListParams } from "@/common/hooks";
import { Card, DataTable, EmptyState, PageIntro, Select, type Column } from "@/common/ui";
import { useMyTeaching } from "../../shared/api/teaching";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import { LEADERBOARD_PATH, formatPoints, type LeaderboardRow } from "../api/behaviour";

type Board = { scope: "SECTION" | "CLASS"; sectionIds: string[]; students: LeaderboardRow[] };

/* AC-18 › Leaderboard: net merit points per student for the year, in a section or across a
   class's sections; equal points share a rank. Teachers: the sections they teach. */
export function LeaderboardTab() {
  const teaching = useMyTeaching();
  const sections = useSectionOptions();
  const { params, setParam, setParams } = useListParams({ classId: "", sectionId: "" });

  const visible = teaching.scoped ? sections.sections.filter(s => teaching.teaches(s.id)) : sections.sections;
  const classOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of visible) if (s.class && !seen.has(s.classId)) seen.set(s.classId, s.class.className);
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [visible]);
  const sectionOptions = sections.options.filter(o =>
    visible.some(s => s.id === o.value && (!params.classId || s.classId === params.classId))
  );

  /* A section, else the whole class; nothing picked: the first section */
  const sectionId = params.sectionId || (!params.classId ? (sectionOptions[0]?.value ?? "") : "");
  const query = sectionId ? { sectionId } : params.classId ? { classId: params.classId } : null;
  const board = useApiGet<Board>(query ? LEADERBOARD_PATH : null, query ?? undefined);
  const wholeClass = board.data?.scope === "CLASS";

  const columns: Column<LeaderboardRow>[] = [
    { key: "rank", header: "#", width: 48, align: "right", render: r => <strong>{r.rank}</strong> },
    {
      key: "student",
      header: "Student",
      render: r => (
        <div style={{ minWidth: 150 }}>
          <Link to={`/users/students/${r.studentId}?tab=behaviour`}>{r.name || "—"}</Link>
          <div className="small muted">
            {r.admissionNumber}
            {r.rollNumber ? ` · roll ${r.rollNumber}` : ""}
          </div>
        </div>
      )
    },
    ...(wholeClass
      ? [
          {
            key: "section",
            header: "Section",
            render: (r: LeaderboardRow) => <span className="nowrap">{r.sectionName ?? "—"}</span>
          }
        ]
      : []),
    {
      key: "net",
      header: "Net points",
      align: "right",
      render: r => (
        <strong className={`bh-points ${r.net > 0 ? "is-up" : r.net < 0 ? "is-down" : ""}`}>
          {formatPoints(r.net)}
        </strong>
      )
    },
    { key: "earned", header: "Earned", align: "right", render: r => r.earned },
    { key: "lost", header: "Lost", align: "right", render: r => r.lost },
    { key: "appreciations", header: "Appreciation", align: "right", render: r => r.appreciations },
    { key: "concerns", header: "Concerns", align: "right", render: r => r.concerns },
    { key: "incidents", header: "Incidents", align: "right", render: r => r.incidents }
  ];

  return (
    <>
      <PageIntro>
        Merit points this year: earned with appreciation, lost with concerns and incidents. Pick a class to compare all
        its sections.
      </PageIntro>
      <Card flush>
        <div className="filter-bar">
          <Select
            label="Class"
            className="select-sm"
            value={params.classId}
            onChange={e => setParams({ classId: e.target.value, sectionId: "" })}
            options={classOptions}
            placeholder="Pick a class"
          />
          <Select
            label="Section"
            className="select-sm"
            value={sectionId}
            onChange={e => setParam("sectionId", e.target.value)}
            options={sectionOptions}
            placeholder={params.classId ? "Whole class" : "Pick a section"}
          />
        </div>
        <DataTable
          rows={board.data?.students}
          rowKey={r => r.studentId}
          loading={board.isLoading}
          error={board.error}
          onRetry={() => void board.refetch()}
          columns={columns}
          empty={
            <EmptyState
              icon={<Trophy />}
              title={query ? "No students" : "Pick a section"}
              message={
                query
                  ? "No students are enrolled here this year."
                  : "The leaderboard shows one section or one class at a time."
              }
            />
          }
        />
      </Card>
    </>
  );
}
