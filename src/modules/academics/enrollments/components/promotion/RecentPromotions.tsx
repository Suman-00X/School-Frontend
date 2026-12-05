import { Badge, Button, Card, DataTable } from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import type { PromotionBatch } from "../../api/enrollments";

/* Promotions out of the header's year: each can be undone as a whole (AUD-061) */
export function RecentPromotions({
  rows,
  yearName,
  sectionName,
  undoingId,
  onUndo
}: {
  rows: PromotionBatch[];
  yearName: string;
  /* The section's title, when it is one of this year's sections the person sees */
  sectionName: (sectionId: string) => string | null;
  /* The batch being undone, if any */
  undoingId: string | null;
  onUndo: (batchId: string, what: string) => void;
}) {
  return (
    <Card flush title="Recent promotions" subtitle={`Out of ${yearName}: each can be undone as a whole`}>
      <DataTable
        rows={rows}
        rowKey={b => b.id}
        columns={[
          {
            key: "section",
            header: "Section",
            render: b => (b.fromSectionId ? (sectionName(b.fromSectionId) ?? "A section") : "One student")
          },
          { key: "when", header: "When", render: b => formatDateTime(b.createdAt) },
          {
            key: "counts",
            header: "Moved",
            render: b => `${b.counts.promoted} promoted, ${b.counts.repeated} repeating, ${b.counts.left} leaving`
          },
          {
            key: "state",
            header: "",
            render: b =>
              b.undoneAt ? (
                <Badge>Undone</Badge>
              ) : (
                <Button
                  size="sm"
                  loading={undoingId === b.id}
                  onClick={() => onUndo(b.id, (b.fromSectionId && sectionName(b.fromSectionId)) || "one student")}
                >
                  Undo
                </Button>
              )
          }
        ]}
      />
    </Card>
  );
}
