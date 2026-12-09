import { useState } from "react";
import { Download, FileArchive } from "lucide-react";
import { errorMessage } from "@/common/api";
import { Alert, Badge, Button, Card, EmptyState, useToast } from "@/common/ui";
import { formatBytes, formatDate, formatDateTime, formatNumber } from "@/common/utils/format";
import {
  exportDownloadLink,
  useExports,
  useRequestExport,
  type SchoolDetail,
  type SchoolExport
} from "../../api/schools";

const exportTone = { READY: "success", FAILED: "danger", EXPIRED: "neutral", QUEUED: "info", RUNNING: "info" } as const;

/* The school's data exports: ask for one, download a ready one */
export function ExportsCard({ school }: { school: SchoolDetail }) {
  const exports = useExports(school.id);
  const request = useRequestExport(school.id);
  const toast = useToast();
  const [fetching, setFetching] = useState<string | null>(null);
  const busy = exports.data?.some(e => e.status === "QUEUED" || e.status === "RUNNING");

  const download = async (item: SchoolExport) => {
    setFetching(item.id);
    try {
      const link = await exportDownloadLink(school.id, item.id);
      window.location.assign(link.url);
    } catch (err) {
      toast.error(err);
    } finally {
      setFetching(null);
    }
  };

  return (
    <Card
      title="Data export"
      subtitle="Every table as CSV, every collection as JSON lines and every uploaded file, with a manifest, in one archive. Download links last a few minutes."
      actions={
        <Button
          size="sm"
          icon={<FileArchive size={14} />}
          loading={request.isPending}
          disabled={busy}
          onClick={() =>
            request.mutate(undefined, {
              onSuccess: res => toast.success(res.message),
              onError: err => toast.error(err)
            })
          }
        >
          Export now
        </Button>
      }
    >
      {exports.error ? (
        <Alert tone="danger">{errorMessage(exports.error)}</Alert>
      ) : !exports.data?.length ? (
        <EmptyState
          title="No exports yet"
          message="Export a school before deleting it, or when it asks for its data."
        />
      ) : (
        <div>
          {exports.data.slice(0, 5).map(item => (
            <div key={item.id} className="lifecycle-row">
              <span className="school-cell">
                <span className="inline-icon">
                  {formatDateTime(item.createdAt)}{" "}
                  <Badge tone={exportTone[item.status]}>
                    {item.status === "READY" ? "Ready" : item.status.toLowerCase()}
                  </Badge>
                </span>
                <span className="small muted">
                  {item.status === "READY" && item.contents
                    ? `${formatBytes(item.sizeBytes ?? 0)} · ${item.contents.tables} tables, ${formatNumber(item.contents.rows)} rows, ${item.contents.files} files · until ${formatDate(item.expiresAt)}`
                    : item.status === "FAILED"
                      ? (item.error ?? "The export failed")
                      : `Asked by ${item.requestedBy}`}
                </span>
              </span>
              {item.status === "READY" && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Download size={14} />}
                  loading={fetching === item.id}
                  onClick={() => void download(item)}
                >
                  Download
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
