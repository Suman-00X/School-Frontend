import { api, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useMoney } from "@/common/hooks";
import { useConfirm } from "@/common/ui";
import type { Copy, Loan, ReturnCondition } from "../../shared/api/types";
import { usePolicy } from "../../policy/api/policy";
import { COPIES_PATH } from "../../copies/api/copies";
import { lostChargeOf } from "../utils/lostCharge";

/* Asks before a return that charges or forgoes money (U20): "Record as lost" says what it
   will charge; "Damaged" with no charge asks whether to add one. Resolves true to go ahead. */
export function useReturnCheck() {
  const confirm = useConfirm();
  const money = useMoney();
  const { can } = useAuth();
  const policy = usePolicy();

  return async (loan: Loan, condition: ReturnCondition, damageCharge: string) => {
    if (condition === "OK") return true;
    if (condition === "DAMAGED") {
      if (damageCharge.trim()) return true;
      return confirm({
        title: "Return as damaged, with no charge?",
        message: `${loan.book.title} is set aside as damaged and ${loan.borrower.name} pays nothing for it. A charge can't be added after the return: to charge for repair or replacement, go back and enter a damage charge.`,
        confirmLabel: "Return with no charge",
        cancelLabel: "Add a charge",
        focusCancel: true
      });
    }

    let price: number | null = null;
    let priceKnown = false;
    if (can("library.copies.read")) {
      try {
        price = (await api.get<Copy>(`${COPIES_PATH}/${segment(loan.copyId)}`)).data.price;
        priceKnown = true;
      } catch {
        /* Say what the policy charges without the price */
      }
    }
    const p = policy.data;
    const amount = p && priceKnown ? lostChargeOf(p, price, loan.lateFine) : null;
    return confirm({
      title: `Record ${loan.book.title} as lost?`,
      message: amount ? (
        <>
          {loan.borrower.name} is charged <strong>{money(amount.total)}</strong>: {money(amount.charge)} to replace the
          copy
          {p && p.lostIncludesLateFine && loan.lateFine > 0 ? ` and ${money(loan.lateFine)} late fine` : ""}. If the
          copy turns up later, record it as found.
        </>
      ) : (
        `${loan.borrower.name} is charged the replacement cost set in the library policy (the copy's price and processing fee, at least the minimum charge).`
      ),
      confirmLabel: amount ? `Record as lost · ${money(amount.total)}` : "Record as lost",
      tone: "danger"
    });
  };
}
