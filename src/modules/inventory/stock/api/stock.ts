import { api, segment } from "@/common/api";
import type { ApiBody, Schemas } from "@/common/api/contract";
import { personName } from "../../shared/utils/format";

export const MOVEMENTS_PATH = "/inventory/movements";

/* Types generated from the API's OpenAPI document (npm run api:types). quantityChange is
   signed: +5 received, −2 issued */
export type Movement = Schemas["StockMovement"];

export type MovementInput = ApiBody<"/inventory/items/{itemId}/movements", "post">;
export const recordMovement = ({ itemId, ...body }: MovementInput & { itemId: string }) =>
  api.post<Movement>(`/inventory/items/${segment(itemId)}/movements`, body);

/* Vendor for receipts, the person or place for issues and returns */
export const counterparty = (m: Movement) =>
  m.type === "RECEIPT" ? (m.vendor?.name ?? null) : personName(m.issuedToUser) || m.issuedTo;
