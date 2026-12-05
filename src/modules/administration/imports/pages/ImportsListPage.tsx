import { useState } from "react";
import { FileUp } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useListParams } from "@/common/hooks";
import { Button, Card, DataTable, EmptyState, Page, PageIntro, Select, StatusBadge, type Column } from "@/common/ui";
import { enumOptions, formatDateTime, relativeTime } from "@/common/utils/format";
import {
  IMPORT_STATUSES,
  IMPORT_TYPE_LABELS,
  useImportTypes,
  useImports,
  type ImportFilters,
  type ImportJob
} from "../api/imports";
import { UploadDialog } from "../components/UploadDialog";

/* AD-02 */
export default function ImportsListPage() {
  const { can } = useAuth();
  /* Whoever may run some kind of import; the dialog offers the kinds they may run */
  const canCreate = can("administration.imports.run");
  const { params, setParam, setPage } = useListParams({ status: "", type: "" });
  const list = useImports({
    ...params,
    status: params.status as ImportFilters["status"],
    type: params.type as ImportFilters["type"]
  });
  const types = useImportTypes();
  const [uploading, setUploading] = useState(false);
  const filtered = !!(params.status || params.type);

  const columns: Column<ImportJob>[] = [
    {
      key: "fileName",
      header: "File",
      render: j => (
        <div>
          <div style={{ fontWeight: 550 }}>{j.fileName}</div>
          <div className="small muted">{j.label ?? IMPORT_TYPE_LABELS[j.type]}</div>
        </div>
      )
    },
    { key: "status", header: "Status", render: j => <StatusBadge status={j.status} /> },
    {
      key: "rows",
      header: "Rows",
      render: j =>
        j.status === "MAPPING" || j.status === "CANCELLED" || j.status === "QUEUED" ? (
          <span>{j.totalRows} in file</span>
        ) : (
          <span className="nowrap">
            <span style={{ color: "var(--success-text)" }}>{j.succeeded} imported</span>
            {" · "}
            {j.skipped ? <span className="muted">{j.skipped} already in · </span> : null}
            <span style={{ color: j.failed ? "var(--danger-text)" : undefined }}>{j.failed} failed</span>
            {" · "}
            {j.totalRows} total
          </span>
        )
    },
    {
      key: "createdAt",
      header: "Uploaded",
      render: j => <span title={formatDateTime(j.createdAt)}>{relativeTime(j.createdAt)}</span>
    },
    {
      key: "finishedAt",
      header: "Finished",
      render: j => (j.finishedAt ? formatDateTime(j.finishedAt) : <span className="muted">—</span>)
    }
  ];

  return (
    <Page>
      {/* The header tab already says "Imports": no title, just what it is for */}
      <PageIntro
        tooltip={false}
        actions={
          canCreate && (
            <Button variant="primary" icon={<FileUp />} onClick={() => setUploading(true)}>
              Import from a file
            </Button>
          )
        }
      >
        Bring in students, staff, opening fee balances, past payments, library books and stock from CSV files. Each kind
        has a template and a dry run, and rows already in the school are skipped.
      </PageIntro>
      <Card flush>
        <div className="filter-bar">
          <Select
            label="Status"
            className="select-sm"
            value={params.status}
            onChange={e => setParam("status", e.target.value)}
            placeholder="Any status"
            options={enumOptions(IMPORT_STATUSES)}
          />
          {(types.data?.length ?? 0) > 1 && (
            <Select
              label="Kind"
              className="select-sm"
              value={params.type}
              onChange={e => setParam("type", e.target.value)}
              placeholder="Any kind"
              options={(types.data ?? []).map(k => ({ value: k.type, label: k.label }))}
            />
          )}
        </div>
        <DataTable
          columns={columns}
          rows={list.rows}
          rowKey={j => j.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          rowHref={j => `/administration/imports/${j.id}`}
          empty={
            <EmptyState
              icon={<FileUp />}
              title={filtered ? "No imports match these filters." : "No imports yet"}
              message={
                filtered ? undefined : "Choose what to import, download its template, fill it in, then upload it."
              }
              actions={
                canCreate &&
                !filtered && (
                  <Button variant="primary" onClick={() => setUploading(true)}>
                    Import from a file
                  </Button>
                )
              }
            />
          }
        />
      </Card>
      {canCreate && <UploadDialog open={uploading} onClose={() => setUploading(false)} />}
    </Page>
  );
}
