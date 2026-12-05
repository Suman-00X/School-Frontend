import { FileImage, FileSpreadsheet, FileText, File as FileIconGeneric } from "lucide-react";
import { kindOf } from "../api/documents";

export function FileTypeIcon({ contentType }: { contentType: string }) {
  const kind = kindOf(contentType);
  const Icon =
    kind === "Image"
      ? FileImage
      : kind === "Excel" || kind === "CSV"
        ? FileSpreadsheet
        : kind === "File"
          ? FileIconGeneric
          : FileText;
  return <Icon size={16} className="muted" aria-label={kind} />;
}
