import { CalendarDays, FileSpreadsheet, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { Badge, Button, ButtonLink, Card } from "@/common/ui";
import { EXAM_TYPE_LABELS, type Exam } from "../../api/exams";
import { useGradeScales } from "../../api/grading";
import { removeBlockedReason } from "../../hooks/useRemoveExam";
import { examDates } from "../../utils/dates";
import { ResultsBadge } from "../ExamBits";

/* The exam's type, results state, dates and grade scale, with its actions */
export function ExamHeaderCard({
  exam,
  onEdit,
  onRemove
}: {
  exam: Exam | undefined;
  onEdit?: () => void;
  onRemove?: () => void;
}) {
  const { can } = useAuth();
  const scales = useGradeScales();
  const scaleName = exam?.gradeScaleId ? scales.byId.get(exam.gradeScaleId)?.name : null;
  return (
    <Card>
      <div className="row-between" style={{ gap: 16, flexWrap: "wrap" }}>
        <div className="stack-sm" style={{ minWidth: 0, gap: 6 }}>
          <div className="row" style={{ gap: 8, minHeight: 22 }}>
            {exam ? (
              <>
                {exam.examType && (
                  <Badge tone={exam.examType === "FINAL" ? "primary" : "neutral"}>
                    {EXAM_TYPE_LABELS[exam.examType]}
                  </Badge>
                )}
                <ResultsBadge exam={exam} />
              </>
            ) : (
              <span className="skeleton" style={{ display: "inline-block", width: 180, height: 14 }} />
            )}
          </div>
          <div className="row small muted" style={{ gap: 14, minHeight: 20 }}>
            {exam ? (
              <>
                <span className="row" style={{ gap: 4 }}>
                  <CalendarDays size={14} /> {examDates(exam) || "Dates not set"}
                </span>
                <span>Grade scale: {exam.gradeScaleId ? (scaleName ?? "—") : "the result policy's"}</span>
                {exam.description && (
                  <span className="exam-desc" title={exam.description}>
                    {exam.description}
                  </span>
                )}
              </>
            ) : (
              <span className="skeleton" style={{ display: "inline-block", width: 240, height: 14 }} />
            )}
          </div>
        </div>
        <div className="row">
          {(can("academics.reportCards.read") || can("academics.resultPublications.read")) && (
            <ButtonLink icon={<FileSpreadsheet />} to={exam ? `/academics/results?examId=${exam.id}` : "#"}>
              Results
            </ButtonLink>
          )}
          {onEdit && (
            <Button icon={<Pencil />} disabled={!exam} onClick={onEdit}>
              Edit exam
            </Button>
          )}
          {onRemove && (
            <span title={(exam && removeBlockedReason(exam)) ?? undefined}>
              <Button
                icon={<Trash2 />}
                variant="danger"
                disabled={!exam || !!removeBlockedReason(exam)}
                onClick={onRemove}
              >
                Remove
              </Button>
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
