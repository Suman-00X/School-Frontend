import { api } from "@/common/api";
import type { Schemas } from "@/common/api/contract";

export const REPORTS_PATH = "/inventory/reports";

/* Types generated from the API's OpenAPI document (npm run api:types) */
export type LowStock = Schemas["InventoryLowStock"];
export type LowStockRow = LowStock["items"][number];

export type Valuation = Schemas["InventoryValuation"];
export type ValuationRow = Valuation["categories"][number];

export type Consumption = Schemas["InventoryConsumption"];
export type ConsumptionRow = Consumption["items"][number];

/* The same endpoint with ?format= returns the file (JSON without it) */
export const exportReport = (
  name: "low-stock" | "valuation" | "consumption",
  format: "csv" | "xlsx",
  query: Record<string, string> = {}
) => api.download(`${REPORTS_PATH}/${name}`, { ...query, format }, `${name}.${format}`);
