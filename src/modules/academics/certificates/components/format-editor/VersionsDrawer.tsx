import { RotateCcw } from "lucide-react";
import { errorMessage } from "@/common/api";
import { useApiMutation } from "@/common/hooks";
import { Alert, Badge, Button, Drawer, Spinner, useConfirm, useToast } from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import {
  FORMAT_SHORT,
  FORMATS_PATH,
  restoreFormat,
  useFormatVersions,
  type FormatType,
  type FormatVersion
} from "../../api/certificates";

/* The format's versions, newest first: open one in the editor or restore it */
export function VersionsDrawer({
  open,
  onClose,
  type,
  inUse,
  canManage,
  dirty,
  onOpen,
  onRestored
}: {
  open: boolean;
  onClose: () => void;
  type: FormatType;
  inUse: number;
  canManage: boolean;
  dirty: boolean;
  onOpen: (version: number) => void;
  onRestored: (saved: FormatVersion) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const versions = useFormatVersions(type, open);
  const restore = useApiMutation(restoreFormat, {
    invalidate: [FORMATS_PATH],
    onSuccess: res => {
      toast.success(res.message);
      onRestored(res.data);
    }
  });

  const ask = async (version: number) => {
    const ok = await confirm({
      title: `Restore version ${version}?`,
      message: `It is saved again as version ${inUse + 1} and new ${type === "REPORT_CARD" ? "report cards" : "certificates"} use it.${dirty ? " Your unsaved changes are discarded." : ""}`,
      confirmLabel: "Restore",
      tone: "primary"
    });
    if (ok) restore.mutate({ type, version });
  };

  const openOld = async (version: number) => {
    if (
      dirty &&
      !(await confirm({
        title: "Discard your changes?",
        message: `Version ${version} replaces what is in the editor.`,
        confirmLabel: "Open"
      }))
    )
      return;
    onOpen(version);
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Versions"
      subtitle={`${type === "REPORT_CARD" ? "Report card" : `${FORMAT_SHORT[type]} certificate`} format, newest first`}
    >
      {versions.isLoading ? (
        <Spinner />
      ) : versions.error ? (
        <Alert tone="danger">{errorMessage(versions.error)}</Alert>
      ) : (
        <ol className="cert-versions">
          {(versions.data ?? []).map(v => (
            <li key={v.id}>
              <div className="row-between">
                <strong>
                  Version {v.version} {v.version === inUse && <Badge tone="success">In use</Badge>}
                </strong>
                <span className="small muted">{formatDateTime(v.createdAt)}</span>
              </div>
              <div className="small muted">
                {[v.note, v.createdByName && `by ${v.createdByName}`].filter(Boolean).join(" · ") || "No note"}
              </div>
              <div className="row" style={{ gap: 6, marginTop: 6 }}>
                <Button size="sm" onClick={() => openOld(v.version)}>
                  Open in editor
                </Button>
                {canManage && v.version !== inUse && (
                  <Button
                    size="sm"
                    icon={<RotateCcw />}
                    loading={restore.isPending && restore.variables?.version === v.version}
                    onClick={() => ask(v.version)}
                  >
                    Restore
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Drawer>
  );
}
