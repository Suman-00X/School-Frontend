import type { LibraryPolicy } from "../../shared/api/types";

/* The replacement charge for a lost copy, as the server works it out: the copy's price plus
   the processing fee, but never below the minimum; the late fine so far on top when the
   policy adds it. In paise, then back to rupees. */
export const lostChargeOf = (
  policy: Pick<LibraryPolicy, "lostProcessingFee" | "lostMinimumCharge" | "lostIncludesLateFine">,
  price: number | null,
  lateFine: number
) => {
  const paise = (n: number | null) => Math.round((n ?? 0) * 100);
  const charge = Math.max(paise(price) + paise(policy.lostProcessingFee), paise(policy.lostMinimumCharge));
  return { charge: charge / 100, total: (charge + (policy.lostIncludesLateFine ? paise(lateFine) : 0)) / 100 };
};
