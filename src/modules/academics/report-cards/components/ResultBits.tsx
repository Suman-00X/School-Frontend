import { Badge, Explained } from "@/common/ui";
import { POLICY_SOURCE_LABELS } from "../../exams/api/grading";
import { RESULT_LABELS, RESULT_TONES, type ResultStatus, type SheetPolicy, type SubjectLine } from "../api/reportCards";

export function ResultBadge({ result }: { result: ResultStatus | null | undefined }) {
  if (!result) return <span className="muted">—</span>;
  return (
    <Badge tone={RESULT_TONES[result]} dot>
      {RESULT_LABELS[result]}
    </Badge>
  );
}

/* A subject's figure in a sheet cell: AB / EX / – or the marks (or grade) */
export function LineValue({ line, showMarks }: { line: SubjectLine | undefined; showMarks: boolean }) {
  if (!line) return <span className="muted">—</span>;
  if (line.status === "NOT_RECORDED")
    return (
      <Explained className="muted" text="Not entered yet">
        –
      </Explained>
    );
  if (line.status === "ABSENT")
    return (
      <Explained text="Absent" className="rc-ab">
        AB
      </Explained>
    );
  if (line.status === "EXEMPT")
    return (
      <Explained text="Exempt" className="rc-ex">
        EX
      </Explained>
    );
  if (!showMarks || line.category === "CO_SCHOLASTIC" || line.marksAwarded === undefined || line.marksAwarded === null)
    return line.grade ?? <span className="muted">—</span>;
  /* With grace: the marks obtained and the grace beside them, "25 (+2)", as the PDF writes it */
  const grace = line.graceMarks ? line.graceMarks : 0;
  return (
    <Explained
      className={line.passed === false ? "rc-failed" : undefined}
      text={
        line.passed === false
          ? "Below the pass mark"
          : grace
            ? `${line.marksObtained ?? line.marksAwarded} marks and ${grace} grace`
            : undefined
      }
    >
      {grace ? `${line.marksObtained ?? line.marksAwarded} (+${grace})` : line.marksAwarded}
    </Explained>
  );
}

/* An overall figure of a card with marks pending is not final, so it isn't shown (U18) */
export function Pending() {
  return (
    <span className="muted" title="Shown once every mark is in">
      —<span className="sr-only"> (marks still to enter)</span>
    </span>
  );
}

export function PolicyLine({
  policy,
  scale
}: {
  policy: SheetPolicy | null | undefined;
  scale?: { name: string } | null;
}) {
  if (!policy) return null;
  return (
    <span className="small muted" title={policy.name}>
      Rules: {policy.name} ({POLICY_SOURCE_LABELS[policy.source] ?? policy.source})
      {scale ? ` · Grade scale: ${scale.name}` : ""}
    </span>
  );
}
