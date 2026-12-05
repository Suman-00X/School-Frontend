import type { Hold } from "../../shared/api/types";

/* The desk link that issues a ready hold: borrower and copy filled in */
export const issueLink = (h: Pick<Hold, "borrowerUserId" | "copy">) =>
  `/library/desk?borrower=${h.borrowerUserId}${h.copy ? `&copy=${encodeURIComponent(h.copy.accessionNumber)}` : ""}`;
