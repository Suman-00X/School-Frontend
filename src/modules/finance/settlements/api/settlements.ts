import { api, LONG_REQUEST_TIMEOUT_MS, type Query } from "@/common/api";
import { useApiList } from "@/common/hooks";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";

export const SETTLEMENTS_PATH = "/finance/settlements";

/* A payout from the payment gateway into the school's bank: amount is what reached the bank,
   fees what the gateway kept, tax included (types generated from the API's OpenAPI document) */
export type Settlement = Schemas["GatewaySettlementRow"];

export type SettlementFilters = ApiQuery<"/finance/settlements">;
type ImportInput = ApiBody<"/finance/settlements/imports", "post">;

export const useSettlements = (q: SettlementFilters) => useApiList<Settlement>(SETTLEMENTS_PATH, q as Query);

export type ImportResult = Schemas["SettlementImport"];

/* Both optional: the last 7 days */
export const importSettlements = (body: ImportInput) =>
  api.post<ImportResult>(`${SETTLEMENTS_PATH}/imports`, body, { timeoutMs: LONG_REQUEST_TIMEOUT_MS });
