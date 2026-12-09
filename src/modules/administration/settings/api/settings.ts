import { api } from "@/common/api";
import { useApiGet, useApiMutation } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";
import type { NumberGrouping, TimeFormat } from "@/common/utils/format";

/* GET /administration/settings */
export type SchoolSettings = {
  id: string;
  name: string;
  code: string;
  address: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  description: string | null;
  timezone: string;
  currency: string;
  country: string;
  /* How times and amounts read across the app (D-90) */
  timeFormat: TimeFormat;
  numberGrouping: NumberGrouping;
  updatedAt: string;
  /* Signed link, valid for an hour */
  logoUrl: string | null;
};

export type SettingsChanges = ApiBody<"/administration/settings", "patch">;
const PATH = "/administration/settings";

/* Same key as the app shell's brand query, so both share one cache entry */
export const useSettings = () => useApiGet<SchoolSettings>(PATH, undefined, { key: [PATH] });

export const useUpdateSettings = () =>
  useApiMutation((changes: SettingsChanges) => api.patch<SchoolSettings>(PATH, changes), { invalidate: [PATH] });

export const useUploadLogo = () =>
  useApiMutation(
    (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api.upload<SchoolSettings>(`${PATH}/logo`, form, { method: "PUT" });
    },
    { invalidate: [PATH] }
  );
