import { useMemo } from "react";
import { currencySymbol, formatMoney } from "@/common/utils/format";
import { useSchoolCurrency } from "./useSchoolCurrency";

/* const money = useMoney(); money(5000) → "₹5,000.00" in the school's currency and number
   grouping, with money.currency ("INR") and money.symbol ("₹"). A missing amount shows as
   blank, or as a zero amount with { missingAsZero: true } (the HR and inventory screens). The
   grouping is read when an amount is formatted, so a change in School settings shows at once. */
export function useMoney({ missingAsZero = false }: { missingAsZero?: boolean } = {}) {
  const currency = useSchoolCurrency();
  return useMemo(() => {
    const fn = (amount: number | string | null | undefined) =>
      formatMoney(missingAsZero ? (amount ?? 0) : amount, currency);
    return Object.assign(fn, { currency, symbol: currencySymbol(currency) });
  }, [currency, missingAsZero]);
}
