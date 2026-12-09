import { api, segment } from "@/common/api";
import { useApiGet, useApiMutation } from "@/common/hooks";
import type { ApiBody } from "@/common/api/contract";
import type { ScanOutcome, StockCheck, StockCheckSummary } from "../../shared/api/types";

export const STOCK_CHECKS_PATH = "/library/stock-checks";

const invalidate = [STOCK_CHECKS_PATH];

export type StockCheckInput = ApiBody<"/library/stock-checks", "post">;
type ScansInput = ApiBody<"/library/stock-checks/{stockCheckId}/scans", "post">;

export const useStockCheck = (id: string) =>
  useApiGet<StockCheck & { summary: StockCheckSummary }>(`${STOCK_CHECKS_PATH}/${segment(id)}`);

export const useStartStockCheck = () =>
  useApiMutation((body: StockCheckInput) => api.post<StockCheck>(STOCK_CHECKS_PATH, body), { invalidate });

export const sendScans = (id: string, codes: ScansInput["codes"]) =>
  api.post<{ results: ScanOutcome[]; summary: StockCheckSummary }>(`${STOCK_CHECKS_PATH}/${segment(id)}/scans`, {
    codes
  });

/* Closing marks copies MISSING and may move holds: copies and holds change too */
export const useCloseStockCheck = () =>
  useApiMutation((id: string) => api.post<StockCheck>(`${STOCK_CHECKS_PATH}/${segment(id)}/closure`), {
    invalidate: [STOCK_CHECKS_PATH, "/library/copies", "/library/books", "/library/catalogue", "/library/holds"]
  });
