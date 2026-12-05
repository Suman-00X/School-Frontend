import { useMoney } from "@/common/hooks";
import type { Loan } from "../../shared/api/types";

/* A fine that still grows says so */
export function FineAmount({ loan, value }: { loan: Pick<Loan, "fineIsFinal" | "status">; value: number }) {
  const money = useMoney();
  if (!value) return <span className="muted">—</span>;
  return (
    <span className="num nowrap">
      {money(value)}
      {!loan.fineIsFinal && loan.status === "ISSUED" && <span className="muted small"> so far</span>}
    </span>
  );
}
