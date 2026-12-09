import { Alert, Skeleton } from "@/common/ui";
import { useMoney } from "@/common/hooks";
import { errorMessage } from "@/common/api";
import { plural } from "@/common/utils/format";
import { useGenerationPreview, type GenerationPreviewInput } from "../api/invoices";

/* The confirm step of Generate invoices (U7): what the run would issue, from a dry run of the
   same request, before anything is written. "11 students × 2 installments = 22 invoices,
   ₹2,64,000.00" when every student gets as many; otherwise the totals. */
export function GenerationPreview({ body }: { body: GenerationPreviewInput }) {
  const money = useMoney();
  const preview = useGenerationPreview(body);
  const p = preview.data;
  if (preview.error)
    return <Alert tone="warning">The count could not be worked out: {errorMessage(preview.error)}</Alert>;
  if (!p)
    return (
      <div className="stack-sm" aria-busy>
        <Skeleton width="70%" />
      </div>
    );
  if (!p.invoices)
    return (
      <Alert tone="info" title="Nothing to issue">
        {p.skipped
          ? `All ${plural(p.skipped, "installment")} due by then are already invoiced.`
          : `No installment is due by then for ${plural(p.students, "student")}.`}
      </Alert>
    );
  const sum =
    p.installmentsEach !== null
      ? `${plural(p.studentsBilled, "student")} × ${plural(p.installmentsEach, "installment")} = ${plural(p.invoices, "invoice")}`
      : `${plural(p.invoices, "invoice")} for ${plural(p.studentsBilled, "student")}`;
  return (
    <Alert tone="info" title={`${sum}, ${money(p.total)}`}>
      {[
        p.byPlan.length > 1 && p.byPlan.map(b => `${b.name}: ${b.invoices}`).join(", "),
        p.skipped > 0 && `${plural(p.skipped, "installment")} already invoiced, skipped`,
        p.studentsBilled < p.students && `${plural(p.students - p.studentsBilled, "student")} with nothing due`
      ]
        .filter(Boolean)
        .join(". ") || "Nothing is issued until you confirm."}
    </Alert>
  );
}
