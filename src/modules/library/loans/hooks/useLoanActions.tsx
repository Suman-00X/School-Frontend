import { useState, type ReactNode } from "react";
import { Ban, HandCoins, RotateCw, SearchCheck, Undo2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useToast } from "@/common/ui";
import type { Loan } from "../../shared/api/types";
import { useRenew } from "../api/loans";
import { CollectFineDialog } from "../components/CollectFineDialog";
import { RecordFoundDialog } from "../components/RecordFoundDialog";
import { ReturnDialog } from "../components/ReturnDialog";
import { WaiveFineDialog } from "../components/WaiveFineDialog";

export type LoanAction = { id: string; label: string; icon: ReactNode; run: () => void; danger?: boolean };

/* Row and drawer actions on a loan (renew, return, collect, waive, found) with their dialogs.
   const { actionsFor, dialogs } = useLoanActions(); … {dialogs} */
export type LoanActionKind = "return" | "renew" | "pay" | "waive" | "found";

export function useLoanActions({
  onDone
}: { onDone?: (loan: Loan, kind: LoanActionKind, message: string) => void } = {}) {
  const { can } = useAuth();
  const toast = useToast();
  const renew = useRenew();
  const [open, setOpen] = useState<{ kind: "return" | "pay" | "waive" | "found"; loan: Loan } | null>(null);
  const circulate = can("library.loans.circulate");
  const waive = can("library.loans.waiveFine");

  const doRenew = (loan: Loan) =>
    renew.mutate(loan.id, {
      onSuccess: res => {
        toast.success(`${loan.book.title}: ${res.message}`);
        onDone?.(res.data, "renew", `${loan.book.title}: ${res.message}`);
      },
      onError: err => toast.error(err)
    });

  const actionsFor = (loan: Loan): LoanAction[] => {
    const owes = loan.fineOutstanding > 0;
    const out: (LoanAction | false)[] = [
      circulate &&
        loan.status === "ISSUED" && {
          id: "return",
          label: "Return",
          icon: <Undo2 />,
          run: () => setOpen({ kind: "return", loan })
        },
      circulate &&
        loan.status === "ISSUED" && { id: "renew", label: "Renew", icon: <RotateCw />, run: () => doRenew(loan) },
      circulate &&
        loan.status === "LOST" && {
          id: "found",
          label: "Record found",
          icon: <SearchCheck />,
          run: () => setOpen({ kind: "found", loan })
        },
      circulate &&
        owes && { id: "pay", label: "Collect fine", icon: <HandCoins />, run: () => setOpen({ kind: "pay", loan }) },
      waive && owes && { id: "waive", label: "Waive fine", icon: <Ban />, run: () => setOpen({ kind: "waive", loan }) }
    ];
    return out.filter(Boolean) as LoanAction[];
  };

  const close = () => setOpen(null);
  const doneAs = (kind: LoanActionKind) => (loan: Loan, message: string) => {
    close();
    onDone?.(loan, kind, message);
  };

  const dialogs = (
    <>
      <ReturnDialog loan={open?.kind === "return" ? open.loan : null} onClose={close} onDone={doneAs("return")} />
      <CollectFineDialog loan={open?.kind === "pay" ? open.loan : null} onClose={close} onDone={doneAs("pay")} />
      <WaiveFineDialog loan={open?.kind === "waive" ? open.loan : null} onClose={close} onDone={doneAs("waive")} />
      <RecordFoundDialog loan={open?.kind === "found" ? open.loan : null} onClose={close} onDone={doneAs("found")} />
    </>
  );

  return { actionsFor, dialogs, renewing: renew.isPending, openPay: (loan: Loan) => setOpen({ kind: "pay", loan }) };
}
