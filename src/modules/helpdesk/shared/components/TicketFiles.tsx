import { useState } from "react";
import { Paperclip, X } from "lucide-react";
import { FileDrop, useToast } from "@/common/ui";
import { formatBytes } from "@/common/utils/format";
import { ATTACH_ACCEPT, ATTACH_HINT, ATTACH_MAX_BYTES, type TicketFile } from "../api/helpdesk";
import "./helpdesk.css";

/* Files on a ticket or reply: each opens through a short-lived signed link */
export function FileLinks({
  files,
  link
}: {
  files: TicketFile[];
  link: (fileId: string) => Promise<{ data: { url: string } }>;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  if (!files.length) return null;
  const open = async (f: TicketFile) => {
    setBusy(f.id);
    /* Opened before the await so popup blockers treat it as the click's window */
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const res = await link(f.id);
      if (tab) tab.location.href = res.data.url;
      else window.open(res.data.url, "_blank", "noopener");
    } catch (e) {
      tab?.close();
      toast.error(e);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="hd-files">
      {files.map(f => (
        <button
          key={f.id}
          type="button"
          className="hd-file"
          onClick={() => void open(f)}
          disabled={busy === f.id}
          title={`${f.fileName} (${formatBytes(f.size)})`}
        >
          <Paperclip size={13} />
          <span>{f.fileName}</span>
          <span className="muted">{formatBytes(f.size)}</span>
        </button>
      ))}
    </div>
  );
}

/* Files picked before sending (uploaded one by one once the ticket or reply exists) */
export function FilePicker({
  files,
  onChange,
  max = 5,
  onReject
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  onReject: (message: string) => void;
}) {
  return (
    <div className="stack-sm">
      <FileDrop
        accept={ATTACH_ACCEPT}
        maxBytes={ATTACH_MAX_BYTES}
        file={null}
        onFile={f => {
          if (!f) return;
          if (files.length >= max) onReject(`${max} files is the most you can attach here.`);
          else onChange([...files, f]);
        }}
        onReject={onReject}
        hint={`${ATTACH_HINT}; up to ${max} files`}
      />
      {/* Always rendered, so picking a file only fills this line */}
      <div className="hd-files" style={{ minHeight: 26, marginTop: 0 }}>
        {files.map((f, i) => (
          <span key={`${f.name}-${i}`} className="hd-file" title={f.name}>
            <Paperclip size={13} />
            <span>{f.name}</span>
            <span className="muted">{formatBytes(f.size)}</span>
            <button
              type="button"
              className="hd-file-remove"
              aria-label={`Remove ${f.name}`}
              onClick={() => onChange(files.filter((_, j) => j !== i))}
            >
              <X size={13} />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
