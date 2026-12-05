import { CheckCircle2 } from "lucide-react";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  DataTable,
  EmptyState,
  FormActions,
  Kpi,
  Page,
  PageHeader
} from "@/common/ui";
import { studentLabel, type BulkPromotionResult, type Enrollment } from "../../api/enrollments";

/* After the promotion: its counts, the students skipped, and undo or another section */
export function PromotionResult({
  result,
  students,
  sourceName,
  yearName,
  toYearName,
  crumbs,
  rosterLink,
  undoing,
  onUndo,
  onAnother
}: {
  result: BulkPromotionResult;
  students: Enrollment[];
  /* The promoted section's title, when known */
  sourceName: string | null;
  yearName: string | undefined;
  toYearName: string;
  crumbs: { label: string; to?: string }[];
  rosterLink: string;
  undoing: boolean;
  onUndo: () => void;
  onAnother: () => void;
}) {
  const names = new Map(students.map(e => [e.studentId, studentLabel(e)]));
  return (
    <Page>
      <PageHeader title="Promotion done" breadcrumbs={crumbs} />
      <div className="kpis">
        <Kpi label="Promoted" value={result.promoted} />
        <Kpi label="Repeating" value={result.repeated} />
        <Kpi label={result.deferred ? "Leaving at year end" : "Left"} value={result.left} />
        <Kpi label="Skipped" value={result.skipped.length} hint={result.skipped.length ? "See below" : undefined} />
      </div>
      {result.deferred && (
        <Alert tone="info">
          The students stay in {sourceName ?? "their section"} for the rest of {yearName} (attendance, marks, fees) and
          move when {toYearName} becomes the current year.
        </Alert>
      )}
      <Card flush title="Skipped" subtitle={result.skipped.length ? "Nothing changed for these students" : undefined}>
        <DataTable
          rows={result.skipped}
          rowKey={s => s.studentId}
          empty={<EmptyState icon={<CheckCircle2 />} title="Nobody was skipped" />}
          columns={[
            { key: "name", header: "Student", render: s => names.get(s.studentId) ?? s.studentId },
            { key: "reason", header: "Why", render: s => s.reason }
          ]}
        />
      </Card>
      <FormActions>
        <ButtonLink to={rosterLink}>Back to the roster</ButtonLink>
        {result.promotionBatchId && (
          <Button loading={undoing} onClick={onUndo}>
            Undo this promotion
          </Button>
        )}
        <Button variant="primary" onClick={onAnother}>
          Promote another section
        </Button>
      </FormActions>
    </Page>
  );
}
