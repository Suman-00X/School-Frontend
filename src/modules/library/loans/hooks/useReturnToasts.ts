import { useToast } from "@/common/ui";
import type { Loan } from "../../shared/api/types";

/* What the desk says after a return */
export function useReturnToasts() {
  const toast = useToast();
  return (loan: Loan, message: string) => {
    toast.success(message);
    if (loan.copy.status === "ON_HOLD")
      toast.warning(`Keep ${loan.copy.accessionNumber} at the desk: it is held for the next reader.`);
  };
}
