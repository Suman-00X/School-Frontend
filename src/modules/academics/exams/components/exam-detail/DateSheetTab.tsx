import { useMemo } from "react";
import { CalendarDays } from "lucide-react";
import { Card, EmptyState, ErrorState, SkeletonBlock } from "@/common/ui";
import { formatDate, weekdayName } from "@/common/utils/format";
import { useSectionOptions } from "../../../shared/hooks/useSectionOptions";
import { sectionTitle } from "../../../shared/utils/sectionTitle";
import { componentLabel, timeRange, useExamPapers, type Exam, type ExamPaper } from "../../api/exams";

/* Days down the side, sections across: which paper each section sits on which day */
export function DateSheetTab({ exam }: { exam: Exam }) {
  const papers = useExamPapers(exam.id);
  const { byId: sectionsById } = useSectionOptions();

  const { days, sections, cell } = useMemo(() => {
    const rows = papers.data ?? [];
    const sectionIds = [...new Set(rows.map(p => p.sectionId))].sort((a, b) => {
      const sa = sectionsById.get(a);
      const sb = sectionsById.get(b);
      return (
        (sa?.class?.classOrder ?? 0) - (sb?.class?.classOrder ?? 0) ||
        (sa?.sectionName ?? "").localeCompare(sb?.sectionName ?? "")
      );
    });
    const dayKeys = [...new Set(rows.map(p => p.examDate ?? ""))].sort((a, b) =>
      a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)
    );
    const map = new Map<string, ExamPaper[]>();
    for (const p of rows) {
      const k = `${p.examDate ?? ""}|${p.sectionId}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(p);
    }
    for (const list of map.values())
      list.sort((a, b) => String(a.startTime ?? "").localeCompare(String(b.startTime ?? "")));
    return {
      days: dayKeys,
      sections: sectionIds,
      cell: (day: string, sid: string) => map.get(`${day}|${sid}`) ?? []
    };
  }, [papers.data, sectionsById]);

  if (papers.error) return <ErrorState error={papers.error} onRetry={() => void papers.refetch()} />;
  if (papers.isLoading) return <SkeletonBlock lines={6} />;
  if (!days.length)
    return (
      <Card>
        <EmptyState
          icon={<CalendarDays />}
          title="No papers to schedule yet"
          message="The date sheet fills in as papers are given a date."
        />
      </Card>
    );

  const weekday = (d: string) => weekdayName(d, "short");
  return (
    <Card flush>
      <div className="table-wrap">
        <table className="table datesheet">
          <thead>
            <tr>
              <th scope="col" className="datesheet-day">
                Date
              </th>
              {sections.map(sid => {
                const s = sectionsById.get(sid);
                return (
                  <th scope="col" key={sid}>
                    {s ? sectionTitle(s) : "Section"}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {days.map(day => (
              <tr key={day || "none"}>
                <td className="datesheet-day">
                  {day ? (
                    <>
                      <strong className="nowrap">{formatDate(day)}</strong>
                      <div className="small muted">{weekday(day)}</div>
                    </>
                  ) : (
                    <span className="muted">Not scheduled</span>
                  )}
                </td>
                {sections.map(sid => (
                  <td key={sid}>
                    {cell(day, sid).map(p => (
                      <div key={p.id} className="datesheet-paper" title={p.displayCode}>
                        <span>
                          {p.subject.subjectName}
                          {p.component ? ` · ${componentLabel(p.component)}` : ""}
                        </span>
                        <span className="small muted">
                          {[timeRange(p), p.room].filter(Boolean).join(" · ") || "Time not set"}
                        </span>
                      </div>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
