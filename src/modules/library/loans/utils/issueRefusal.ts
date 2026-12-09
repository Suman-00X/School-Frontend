import type { BorrowerAccount, ItemType } from "../../shared/api/types";
import { LOANABLE_ITEM_TYPES } from "../../shared/utils/labels";

/* Why an issue to this borrower would be refused outright, before Issue is pressed (U19):
   the account isn't active, the copy is for reference, or the circulation rules refuse its
   item type (no rule, or a loan limit reached). `itemType` null: the copy isn't known yet,
   so only refusals that cover every type count. Policy blocks (overdue, fines) are not
   here: a librarian may override those with a reason. */
export function issueRefusal(account: BorrowerAccount | undefined, itemType: ItemType | null): string | null {
  if (itemType === "REFERENCE") return "For reference: it stays in the library";
  if (!account) return null;
  if (account.borrower.status !== "ACTIVE")
    return `${account.borrower.name}'s account is ${account.borrower.status.toLowerCase()}: it can't borrow`;
  const refusals = account.refusals;
  if (itemType) return refusals.find(r => r.itemType === itemType)?.message ?? null;
  return refusals.length && refusals.length >= LOANABLE_ITEM_TYPES.length ? refusals[0]!.message : null;
}
