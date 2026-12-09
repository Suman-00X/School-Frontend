import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, segment } from "@/common/api";
import { useApiList, useApiMutation } from "@/common/hooks";
import type { ApiBody, ApiQuery } from "@/common/api/contract";

export type ImportStatus = "MAPPING" | "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";
export const IMPORT_STATUSES: ImportStatus[] = ["MAPPING", "QUEUED", "PROCESSING", "COMPLETED", "FAILED", "CANCELLED"];
export const RUNNING: ImportStatus[] = ["QUEUED", "PROCESSING"];

/* The kinds of import (AUD-031): students, staff, opening balances, past payments, library, stock */
export type ImportType = "STUDENTS" | "STAFF" | "FEE_BALANCES" | "PAST_PAYMENTS" | "LIBRARY_BOOKS" | "INVENTORY_STOCK";

/* GET /administration/imports/types: the kinds the caller may run */
export type ImportKind = {
  type: ImportType;
  slug: string;
  label: string;
  description: string;
  options: { option: string; label: string }[];
  fields: { field: string; label: string; required: boolean; hint?: string }[];
};

/* What a finished import reports, by kind */
export type ImportSummary = {
  admissionNumbers?: { series: string; prefix: string; width: number; next: string | null; highest: string } | null;
  accountsByRole?: Record<string, number>;
  invitationsPending?: number;
  openingBalances?: { invoices: number; total: number; asOfDate: string };
  pastPayments?: { recorded: number; total: number };
  library?: { books: number; copies: number };
  openingStock?: { items: number; value: number; asOfDate: string };
};

export type DryRun = {
  checkedAt: string;
  totalRows: number;
  wouldCreate: number;
  wouldSkip: number;
  failed: number;
  rowErrors?: RowError[];
};

/* A row of GET /administration/imports */
export type ImportJob = {
  id: string;
  type: ImportType;
  label?: string;
  status: ImportStatus;
  fileName: string;
  options: Record<string, string | boolean | undefined>;
  mapping: Record<string, string>;
  totalRows: number;
  processedRows: number;
  succeeded: number;
  skipped?: number;
  failed: number;
  summary?: ImportSummary;
  dryRun?: DryRun;
  accountsCreated?: number;
  invitationsSentAt?: string;
  failureReason?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  finishedAt?: string;
};

export type MappingField = { field: string; label: string; required: boolean; column: string | null };
export type MappingColumn = { header: string; mapped: boolean; samples: string[] };
export type PreviewRow = { row: number; ok: boolean; skip?: boolean; message?: string };
export type RowError = { row: number; message: string };

/* GET /administration/imports/:importId. While MAPPING it carries the mapping view
   (columns as objects); afterwards columns are the plain headers. */
export type ImportView = Omit<ImportJob, "columns"> & {
  rowErrors: RowError[];
  columns: MappingColumn[] | string[];
  fields?: MappingField[];
  missingRequired?: string[];
  preview?: PreviewRow[];
};

const BASE = "/administration/imports";

export type ImportFilters = ApiQuery<"/administration/imports">;
type MappingBody = ApiBody<"/administration/imports/{importId}", "patch">;

export const useImports = (query: ImportFilters) => useApiList<ImportJob>(BASE, query);

/* Polls every 3 s while the import is queued or running */
export const useImport = (importId: string | undefined) =>
  useQuery({
    queryKey: [`${BASE}/${importId}`],
    enabled: !!importId,
    queryFn: async ({ signal }) =>
      (await api.get<ImportView>(`${BASE}/${segment(importId!)}`, undefined, { signal })).data,
    refetchInterval: q => (q.state.data && RUNNING.includes(q.state.data.status) ? 3000 : false)
  });

export const useImportTypes = () =>
  useQuery({
    queryKey: [`${BASE}/types`],
    queryFn: async ({ signal }) => (await api.get<ImportKind[]>(`${BASE}/types`, undefined, { signal })).data,
    staleTime: 5 * 60_000
  });

export const IMPORT_TYPE_LABELS: Record<ImportType, string> = {
  STUDENTS: "Students",
  STAFF: "Teachers and staff",
  FEE_BALANCES: "Opening fee balances",
  PAST_PAYMENTS: "Past payments",
  LIBRARY_BOOKS: "Library books",
  INVENTORY_STOCK: "Stock items"
};

export const downloadTemplate = (slug = "students") =>
  api.download(`${BASE}/${slug}/template`, undefined, `${slug}-import-template.csv`);

export type UploadOptions = Record<string, string | boolean | undefined>;

/* Options go in the query; empty ones are left out so the API's defaults apply */
export const useUpload = () =>
  useApiMutation(
    ({ slug, file, options }: { slug: string; file: File; options: UploadOptions }) => {
      const form = new FormData();
      form.append("file", file);
      const query = Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined && v !== ""));
      return api.upload<ImportView>(`${BASE}/${slug}`, form, { query });
    },
    { invalidate: [BASE] }
  );

/* Writes on one import answer with its fresh view: show it at once, then refresh the list */
function useImportWrite<TVars>(importId: string, fn: (vars: TVars) => Promise<{ data: ImportView; message: string }>) {
  const qc = useQueryClient();
  return useApiMutation(fn, {
    invalidate: [BASE],
    onSuccess: res => qc.setQueryData([`${BASE}/${importId}`], res.data)
  });
}

export const useUpdateMapping = (importId: string) =>
  useImportWrite(importId, (mapping: MappingBody["mapping"]) =>
    api.patch<ImportView>(`${BASE}/${segment(importId)}`, { mapping })
  );

export const useStartImport = (importId: string) =>
  useImportWrite(importId, () => api.post<ImportView>(`${BASE}/${segment(importId)}/start`));

/* Every row checked as starting would; nothing saved */
export const useDryRun = (importId: string) =>
  useImportWrite(importId, () => api.post<ImportView>(`${BASE}/${segment(importId)}/dry-run`));

/* Set-password invitations for the accounts a finished staff import created */
export const useSendInvitations = (importId: string) =>
  useApiMutation(() => api.post<{ invited: number; skipped: unknown[] }>(`${BASE}/${segment(importId)}/invitations`), {
    invalidate: [BASE]
  });

export const useCancelImport = (importId: string) =>
  useImportWrite(importId, () => api.delete<ImportView>(`${BASE}/${segment(importId)}`));
