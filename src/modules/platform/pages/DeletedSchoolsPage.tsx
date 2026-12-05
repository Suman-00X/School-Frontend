import { Archive } from "lucide-react";
import { Badge, Card, DataTable, EmptyState, Page, PageHeader, type Column } from "@/common/ui";
import { formatDate, formatDateTime } from "@/common/utils/format";
import { useTombstones, type Tombstone } from "../api/schools";

/* PL-06. Schools that were deleted: what is kept of them (code, name, dates, who asked for the
   deletion and which export was made first). Their data is gone. */
export default function DeletedSchoolsPage() {
  const tombstones = useTombstones();
  const columns: Column<Tombstone>[] = [
    {
      key: "name",
      header: "School",
      primary: true,
      render: t => (
        <span className="school-cell">
          <span className="school-cell-name">{t.name}</span>
          <span className="small muted mono">{t.code}</span>
        </span>
      )
    },
    { key: "created", header: "Onboarded", width: 120, render: t => formatDate(t.schoolCreatedAt) },
    {
      key: "asked",
      header: "Deletion confirmed",
      render: t => (
        <span className="school-cell">
          <span>{formatDateTime(t.deletionRequestedAt)}</span>
          <span className="small muted">{t.deletionRequestedBy ?? "—"}</span>
        </span>
      )
    },
    { key: "deleted", header: "Deleted", width: 170, render: t => formatDateTime(t.deletedAt) },
    {
      key: "export",
      header: "Export",
      width: 140,
      render: t =>
        t.exportOverridden ? (
          <Badge tone="warning">Deleted without one</Badge>
        ) : (
          <Badge tone="success">Exported first</Badge>
        )
    }
  ];
  return (
    <Page>
      <PageHeader
        title="Deleted schools"
        subtitle="What remains of each deleted school: its code, name and dates. Its databases, files and records are gone."
      />
      <Card flush>
        <DataTable
          columns={columns}
          rows={tombstones.data}
          rowKey={t => t.id}
          loading={tombstones.isPending}
          error={tombstones.error}
          onRetry={() => void tombstones.refetch()}
          empty={<EmptyState icon={<Archive />} title="No school has been deleted" />}
        />
      </Card>
    </Page>
  );
}
