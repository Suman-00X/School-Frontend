import { Badge, Card, Kpi } from "@/common/ui";
import { studentLabel, type Enrollment, type PromotionAction } from "../../api/enrollments";
import type { Choice } from "./choices";

/* Step 3: the counts, what the promotion does, and every exception */
export function ReviewStep({
  counts,
  students,
  choiceOf,
  targetName,
  sourceName,
  yearName,
  toYearName
}: {
  counts: Record<PromotionAction, number>;
  students: Enrollment[];
  choiceOf: (e: Enrollment) => Choice;
  /* The target section's title, when one is picked */
  targetName: string | null;
  sourceName: string;
  yearName: string;
  toYearName: string;
}) {
  return (
    <div className="stack">
      <div className="kpis">
        <Kpi
          label="Promoted"
          value={counts.PROMOTE}
          hint={targetName ? `Into ${targetName} unless another section was picked` : undefined}
        />
        <Kpi label="Repeating" value={counts.REPEAT} />
        <Kpi label="Leaving" value={counts.LEAVE} hint="Their transport seat and hostel bed end" />
      </div>
      <Card title="What happens">
        <ul className="small enrollments-notes">
          <li>
            Each student gets a place in {toYearName}; their {yearName} enrollment in {sourceName} closes.
          </li>
          <li>
            The new section is numbered by the school's roll-number rule; a section that already has students keeps
            their numbers.
          </li>
          <li>Students already enrolled in {toYearName} are skipped and listed afterwards.</li>
        </ul>
        {counts.REPEAT + counts.LEAVE > 0 && (
          <div className="row" style={{ marginTop: 10, gap: 6 }}>
            {students
              .filter(e => choiceOf(e).action !== "PROMOTE")
              .map(e => (
                <Badge key={e.studentId} tone={choiceOf(e).action === "LEAVE" ? "warning" : "info"}>
                  {studentLabel(e)}: {choiceOf(e).action === "LEAVE" ? "leaves" : "repeats"}
                </Badge>
              ))}
          </div>
        )}
      </Card>
    </div>
  );
}
