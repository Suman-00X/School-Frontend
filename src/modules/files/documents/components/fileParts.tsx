import { FileImage, FileSpreadsheet, FileText, File as FileIconGeneric } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useToast } from "@/common/ui";
import { fullName } from "@/common/utils/format";
import { useRecordsById } from "@/common/hooks";
import { studentName, type StudentRef } from "@/modules/users";
import { downloadUrl, kindOf, useStaffById, type StoredFile } from "../api/documents";

export function FileTypeIcon({ contentType }: { contentType: string }) {
  const kind = kindOf(contentType);
  const Icon = kind === "Image" ? FileImage : kind === "Excel" || kind === "CSV" ? FileSpreadsheet : kind === "File" ? FileIconGeneric : FileText;
  return <Icon size={16} className="muted" aria-label={kind} />;
}

/* Names for owners and uploaders. Rows carry the owner's name (ownerName); for older rows the
   students and staff of the files on screen are fetched by id (when the person may read them).
   Uploaders come with their name ("You" for the viewer). */
export function useFileNames(files: Pick<StoredFile, "ownerType" | "ownerId">[] = []) {
  const { me, can } = useAuth();
  const canStudents = can("users.students.read");
  const studentIds = files.filter(f => f.ownerType === "STUDENT").map(f => f.ownerId);
  const students = { allowed: canStudents, byId: useRecordsById<StudentRef>("/users/students", studentIds, { enabled: canStudents, idOf: r => r.id }) };
  const staff = useStaffById(files.filter(f => f.ownerType === "STAFF").map(f => f.ownerId));
  return {
    owner: (f: Pick<StoredFile, "ownerType" | "ownerId" | "ownerName">): string | null => {
      if (f.ownerType === "GENERAL") return "Whole school";
      if (f.ownerName) return f.ownerName;
      if (f.ownerType === "STUDENT") {
        const s = students.byId.get(f.ownerId);
        return s ? `${studentName(s)} · ${s.admissionNumber}` : null;
      }
      const s = staff.byId.get(f.ownerId);
      return s ? fullName(s.user) : null;
    },
    ownerLink: (f: Pick<StoredFile, "ownerType" | "ownerId">): string | null =>
      f.ownerType === "STUDENT" && students.allowed ? `/users/students/${f.ownerId}?tab=documents` : f.ownerType === "STAFF" && staff.allowed ? `/users/staff/${f.ownerId}` : null,
    uploader: (f: Pick<StoredFile, "uploadedBy" | "uploadedByName">): string | null =>
      !f.uploadedBy ? null : f.uploadedBy === me?.account.id ? "You" : f.uploadedByName
  };
}

/* Open the signed link in a new tab. The tab opens before the request so pop-up blockers let it
   through; the link expires after 5 minutes, so it is fetched on every click. */
export function useDownload() {
  const toast = useToast();
  return async (f: StoredFile) => {
    const tab = window.open("", "_blank");
    try {
      const res = await downloadUrl(f.id);
      if (tab) {
        tab.opener = null;
        tab.location.href = res.data.url;
      } else window.location.assign(res.data.url);
    } catch (e) {
      tab?.close();
      toast.error(e);
    }
  };
}
