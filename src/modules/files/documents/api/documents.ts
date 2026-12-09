import { useMemo } from "react";
import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useRecordsById, useServerSearch } from "@/common/hooks";
import { fullName } from "@/common/utils/format";
import type { ApiQuery } from "@/common/api/contract";

export const OWNER_TYPES = ["STUDENT", "STAFF", "GENERAL"] as const;
export type OwnerType = (typeof OWNER_TYPES)[number];
export type FileCategory = "PHOTO" | "DOCUMENT";

/* GET /files rows; GET /files/:fileId adds the checksum */
export type StoredFile = {
  id: string;
  ownerType: OwnerType;
  /* Student or staff-member id; the school's id for GENERAL */
  ownerId: string;
  category: FileCategory;
  /* Student and staff files (AUD-067); absent on files from before types existed */
  documentType?: string | null;
  fileName: string;
  contentType: string;
  size: number;
  description: string | null;
  /* The uploader's user id and name (null when the account is gone) */
  uploadedBy: string | null;
  uploadedByName: string | null;
  /* The student's ("Name · ADM26-0001") or staff member's name; null for general files */
  ownerName?: string | null;
  checksum?: string;
  createdAt: string;
};

export const FILES_PATH = "/files";

export const FILE_CATEGORIES: FileCategory[] = ["DOCUMENT", "PHOTO"];

/* What the backend accepts per category (files CATEGORY_RULES) */
export const FILE_RULES: Record<FileCategory, { accept: string; maxBytes: number; hint: string; label: string }> = {
  DOCUMENT: {
    label: "Document",
    accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,image/jpeg,image/png,image/webp",
    maxBytes: 10 * 1024 * 1024,
    hint: "PDF, Word, Excel, PowerPoint, text, CSV or an image, up to 10 MB"
  },
  PHOTO: {
    label: "Photo",
    accept: "image/jpeg,image/png,image/webp",
    maxBytes: 5 * 1024 * 1024,
    hint: "JPEG, PNG or WebP, up to 5 MB"
  }
};

/* What each tab needs, beyond files.documents.read (which reaches the page and the general files) */
export const OWNER_PERMISSIONS: Record<OwnerType, string> = {
  STUDENT: "files.documents.readStudent",
  STAFF: "files.documents.readStaff",
  GENERAL: "files.documents.read"
};

export const OWNER_LABELS: Record<OwnerType, { tab: string; one: string }> = {
  STUDENT: { tab: "Student documents", one: "Student" },
  STAFF: { tab: "Staff documents", one: "Staff member" },
  GENERAL: { tab: "General", one: "Whole school" }
};

/* Multipart: the OpenAPI document describes only the file part, so the form fields are typed here */
export const uploadFile = (input: {
  ownerType: OwnerType;
  ownerId: string;
  category: FileCategory;
  description: string;
  file: File;
  documentType?: ApiQuery<"/files">["documentType"];
  aadhaarMasked?: boolean;
}) => {
  const form = new FormData();
  form.append("ownerType", input.ownerType);
  if (input.ownerType !== "GENERAL") form.append("ownerId", input.ownerId);
  form.append("category", input.category);
  if (input.documentType && input.category === "DOCUMENT") form.append("documentType", input.documentType);
  if (input.aadhaarMasked) form.append("aadhaarMasked", "true");
  if (input.description.trim()) form.append("description", input.description.trim());
  form.append("file", input.file);
  return api.upload<StoredFile>(FILES_PATH, form);
};

export const deleteFile = (id: string) => api.delete<null>(`${FILES_PATH}/${segment(id)}`);

/* A signed link valid for 5 minutes; needs no token. Never cache it. */
export const downloadUrl = (id: string) =>
  api.get<{ url: string; fileName: string; contentType: string; expiresAt: string }>(
    `${FILES_PATH}/${segment(id)}/download-url`
  );

type StaffRow = {
  id: string;
  userId: string;
  employeeCode: string;
  designation: string | null;
  user: { id: string; firstName: string; lastName: string; email: string; role: string };
};

/* Staff records the person may list (ADMIN, PRINCIPAL) for the owner picker: searched on the
   server as the person types (20 matches), with the chosen one fetched by id */
export function useStaffSearch(chosen: string) {
  const { can } = useAuth();
  const allowed = can("users.staff.read");
  const s = useServerSearch<StaffRow>("/users/staff", {
    chosen: [chosen],
    enabled: allowed,
    query: { sort: "name" },
    idOf: r => r.id
  });
  const options = useMemo(() => {
    const seen = new Set<string>();
    return [...s.chosen, ...s.matches]
      .filter(r => !seen.has(r.id) && !!seen.add(r.id))
      .map(r => ({
        value: r.id,
        label: fullName(r.user),
        description: [r.employeeCode, r.designation].filter(Boolean).join(" · ")
      }));
  }, [s.chosen, s.matches]);
  return { allowed, options, onSearch: s.setSearch, isLoading: s.isLoading };
}

/* Staff records by id (the owners named on screen) */
export function useStaffById(ids: string[]) {
  const { can } = useAuth();
  const allowed = can("users.staff.read");
  return { allowed, byId: useRecordsById<StaffRow>("/users/staff", ids, { enabled: allowed, idOf: r => r.id }) };
}

/* "PDF", "Word", "Image"… from the content type */
export function kindOf(contentType: string) {
  if (contentType.startsWith("image/")) return "Image";
  if (contentType === "application/pdf") return "PDF";
  if (/word/.test(contentType)) return "Word";
  if (/excel|spreadsheet/.test(contentType)) return "Excel";
  if (/powerpoint|presentation/.test(contentType)) return "PowerPoint";
  if (contentType === "text/csv") return "CSV";
  if (contentType.startsWith("text/")) return "Text";
  return "File";
}
