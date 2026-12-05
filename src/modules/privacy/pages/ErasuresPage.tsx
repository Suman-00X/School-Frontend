import { useState } from "react";
import { useApiList, useListParams } from "@/common/hooks";
import {
  Badge,
  Card,
  DataTable,
  Drawer,
  JsonView,
  PageHeader,
  Pagination,
  SkeletonBlock,
  type Column
} from "@/common/ui";
import { formatDate, formatDateTime } from "@/common/utils/format";
import {
  ERASURES_PATH,
  ERASURE_REASONS,
  STATUTORY_PATH,
  useStatutoryRecord,
  type Erasure,
  type StatutoryRecord
} from "../api/privacy";

const reasonLabel = (reason: string) => ERASURE_REASONS.find(r => r.value === reason)?.label ?? reason;

/* AUD-016a: who was erased, when and why (no erased values), and the statutory records kept of
   them, decrypted for the administrator */
export default function ErasuresPage() {
  const { params, setPage } = useListParams({});
  const erasures = useApiList<Erasure>(ERASURES_PATH, { page: params.page, limit: params.limit });
  const records = useApiList<StatutoryRecord>(STATUTORY_PATH, { limit: 50 });
  const [open, setOpen] = useState<string | null>(null);

  const columns: Column<Erasure>[] = [
    { key: "createdAt", header: "When", render: e => formatDateTime(e.createdAt) },
    {
      key: "subject",
      header: "Who",
      render: e => (
        <span className="mono">
          {e.subjectType.toLowerCase()} {e.subjectCode}
        </span>
      )
    },
    { key: "reason", header: "Why", render: e => reasonLabel(e.reason) + (e.reference ? ` (${e.reference})` : "") },
    {
      key: "status",
      header: "Status",
      render: e =>
        e.status === "COMPLETED" ? (
          <Badge tone="success">Done</Badge>
        ) : (
          <Badge tone="warning">Partly done: {e.failedSteps.join(", ")}</Badge>
        )
    },
    { key: "via", header: "", render: e => e.viaErasureId && <span className="muted small">with a student</span> }
  ];
  const recordColumns: Column<StatutoryRecord>[] = [
    {
      key: "kind",
      header: "Record",
      render: r => (r.kind === "ADMISSION_REGISTER" ? "Admission register entry" : "Service record")
    },
    { key: "code", header: "Code", render: r => <span className="mono">{r.subjectCode}</span> },
    { key: "createdAt", header: "Kept since", render: r => formatDate(r.createdAt) },
    { key: "retainUntil", header: "Until", render: r => formatDate(r.retainUntil) }
  ];

  return (
    <div className="stack">
      <PageHeader
        title="Erasures"
        subtitle="To erase someone, open their profile (Users) and choose Erase data. This list records each erasure without the erased data."
      />
      <Card flush title="Erasures">
        <DataTable
          columns={columns}
          rows={erasures.rows}
          rowKey={e => e.id}
          loading={erasures.isLoading}
          error={erasures.error}
        />
        {erasures.meta && <Pagination meta={erasures.meta} onPageChange={setPage} />}
      </Card>
      <Card
        flush
        title="Statutory records"
        subtitle="What the school keeps of erased people; encrypted, administrators only"
      >
        <DataTable
          columns={recordColumns}
          rows={records.rows}
          rowKey={r => r.id}
          loading={records.isLoading}
          error={records.error}
          onRowClick={r => setOpen(r.id)}
        />
      </Card>
      {open && <RecordDrawer id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function RecordDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const record = useStatutoryRecord(id);
  return (
    <Drawer open wide onClose={onClose} title="Statutory record">
      {record.data ? <JsonView value={record.data.payload} /> : <SkeletonBlock lines={8} />}
    </Drawer>
  );
}
