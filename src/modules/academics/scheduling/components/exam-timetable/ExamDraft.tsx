import { useMemo } from "react";
import { Badge, Kpi } from "@/common/ui";
import { formatDate, hhmm } from "@/common/utils/format";
import { componentLabel, type ExamPaper } from "../../../exams/api/exams";
import type { ExamRun } from "../../api/scheduling";
import { seconds } from "../../utils/links";
import { AgentBadge, IssueList, Reasons, RunStatusBadge } from "../RunBits";

/* The draft by date → sitting → subject → sections */
export function ExamDraft({
  run,
  paperById,
  sectionName
}: {
  run: ExamRun;
  paperById: Map<string, ExamPaper>;
  sectionName: (p: ExamPaper) => string;
}) {
  const { score, issues, unplaced, changes, stats, window: span } = run.report;

  const days = useMemo(() => {
    type Subject = { key: string; title: string; time: string; sections: string[]; kept: boolean };
    type Sitting = { key: string; name: string; time: string; subjects: Map<string, Subject> };
    const byDate = new Map<string, Map<string, Sitting>>();
    for (const row of run.result?.rows ?? []) {
      const paper = paperById.get(row.paperId);
      const sittingKey = row.session ?? row.startTime;
      const named = run.request.sessions?.find(s => s.name === row.session);
      if (!byDate.has(row.examDate)) byDate.set(row.examDate, new Map());
      const sittings = byDate.get(row.examDate)!;
      if (!sittings.has(sittingKey))
        sittings.set(sittingKey, {
          key: sittingKey,
          name: row.session ?? (row.kept ? "Already scheduled" : "Sitting"),
          time: named ? `${named.startTime}–${named.endTime}` : `${hhmm(row.startTime)}–${hhmm(row.endTime)}`,
          subjects: new Map()
        });
      const sitting = sittings.get(sittingKey)!;
      const title = paper
        ? `${paper.subject.subjectName}${paper.component ? ` · ${componentLabel(paper.component)}` : ""}`
        : "Paper";
      const time = `${hhmm(row.startTime)}–${hhmm(row.endTime)}`;
      const key = `${paper?.subjectId ?? row.paperId}|${paper?.component ?? ""}|${time}|${row.kept ? 1 : 0}`;
      const subject = sitting.subjects.get(key) ?? {
        key,
        title,
        time: time === sitting.time ? "" : time,
        sections: [],
        kept: !!row.kept
      };
      subject.sections.push(paper ? sectionName(paper) : "A section");
      sitting.subjects.set(key, subject);
    }
    return [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, sittings]) => ({
        date,
        sittings: [...sittings.values()]
          .sort((a, b) => a.time.localeCompare(b.time))
          .map(s => ({ ...s, subjects: [...s.subjects.values()].sort((a, b) => a.title.localeCompare(b.title)) }))
      }));
  }, [run, paperById, sectionName]);

  const weekday = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { weekday: "long" });

  return (
    <div className="stack">
      <div className="row" style={{ gap: 8 }}>
        <strong>{run.summary}</strong>
        <RunStatusBadge run={run} />
        <AgentBadge run={run} />
      </div>
      <div className="kpis">
        <Kpi
          label="Papers placed"
          value={`${score.placedPapers} / ${score.requiredPapers}`}
          hint={score.complete ? "Complete" : `${score.requiredPapers - score.placedPapers} without a date`}
        />
        <Kpi
          label="Dates"
          value={score.firstDate ? `${days.length} day${days.length === 1 ? "" : "s"}` : "—"}
          hint={score.firstDate ? `${formatDate(score.firstDate)} – ${formatDate(score.lastDate)}` : undefined}
        />
        <Kpi
          label="Window"
          value={span ? `${span.schoolDays} school days` : "—"}
          hint={span?.closedDays ? `${span.closedDays} closed days skipped` : undefined}
        />
        <Kpi
          label="Search"
          value={seconds(stats.elapsedMs)}
          hint={changes.keep ? `${changes.keep} papers kept` : `${stats.attempts} fresh starts`}
        />
      </div>

      {(issues.length > 0 || unplaced.length > 0) && (
        <div className="stack-sm">
          <div className="section-title">{unplaced.length ? "Not placed" : "Problems"}</div>
          {unplaced.length > 0 && (
            <ul className="sch-unplaced">
              {unplaced.map(u => (
                <li key={u.paperIds.join(",")}>
                  <div>
                    <strong>{u.subjectName}</strong>
                    <span className="muted"> · {u.sectionNames.join(", ")}</span>
                  </div>
                  <Reasons reasons={u.reasons} />
                </li>
              ))}
            </ul>
          )}
          {issues.length > 0 && <IssueList issues={issues} links={false} />}
        </div>
      )}

      <div className="sch-exam-days">
        {days.map(d => (
          <section key={d.date} className="sch-exam-day">
            <div className="sch-exam-date">
              <strong className="nowrap">{formatDate(d.date)}</strong>
              <span className="small muted">{weekday(d.date)}</span>
            </div>
            <div className="stack-sm" style={{ minWidth: 0 }}>
              {d.sittings.map(s => (
                <div key={s.key} className="sch-exam-sitting">
                  <div className="small muted">
                    {s.name} · {s.time}
                  </div>
                  <ul>
                    {s.subjects.map(x => (
                      <li key={x.key}>
                        <span className="sch-exam-subject">
                          {x.title}
                          {x.time && <span className="small muted"> · {x.time}</span>}
                          {x.kept && <Badge>Kept</Badge>}
                        </span>
                        <span className="small muted">{x.sections.join(", ")}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
