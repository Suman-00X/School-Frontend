import { api } from "@/common/api";
import type { ApiQuery } from "@/common/api/contract";

/* UDISE+ and APAAR student files (backend reports/government-exports), for schools whose NEP policy opts in */

export const GOV_EXPORTS_PATH = "/reports/government-exports";

export type Readiness = {
  academicYear: { id: string; yearName: string };
  udiseCode: string | null;
  udiseExport: boolean;
  apaarExport: boolean;
  students: number;
  ready: { udise: number; apaar: number };
  apaar: { generated: number; consentGiven: number; consentPending: number };
  missing: { key: string; label: string; count: number }[];
  gaps: { studentId: string; name: string; section: string; rollNumber: string | null; missing: string[] }[];
};

export type ExportFormat = "xlsx" | "csv";

/* The page always says the format */
type UdiseQuery = ApiQuery<"/reports/government-exports/udise"> & { format: ExportFormat };
type ApaarQuery = ApiQuery<"/reports/government-exports/apaar"> & { format: ExportFormat };

export const downloadUdise = (q: UdiseQuery) =>
  api.download(`${GOV_EXPORTS_PATH}/udise`, q, `udise-plus-students.${q.format}`);

export const downloadApaar = (q: ApaarQuery) =>
  api.download(`${GOV_EXPORTS_PATH}/apaar`, q, `apaar-students.${q.format}`);
