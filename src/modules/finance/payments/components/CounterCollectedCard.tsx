import { useState } from "react";
import { CheckCircle2, Printer } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useMoney } from "@/common/hooks";
import { Button, Card, EmptyState, useToast } from "@/common/ui";
import { METHOD_LABELS } from "../../shared/api/records";
import { downloadReceipt, type Payment } from "../api/payments";

/* FI-08 · A payment just recorded: print its receipt, collect another invoice or go to the next student */
export function CounterCollectedCard({
  payment,
  message,
  moreOpen,
  onAnother,
  onNext
}: {
  payment: Payment;
  message: string;
  moreOpen: boolean;
  onAnother: () => void;
  onNext: () => void;
}) {
  const money = useMoney();
  const toast = useToast();
  const { can } = useAuth();
  const [printing, setPrinting] = useState(false);
  const print = async () => {
    setPrinting(true);
    try {
      await downloadReceipt(payment);
    } catch (e) {
      toast.error(e);
    } finally {
      setPrinting(false);
    }
  };
  return (
    <Card>
      <EmptyState
        icon={<CheckCircle2 />}
        title={message || `Payment received. Receipt ${payment.receiptNumber}`}
        message={
          <>
            {money(payment.amount)} by {METHOD_LABELS[payment.method] ?? payment.method}.{" "}
            {payment.balanceAfter
              ? `Still due on this invoice: ${money(payment.balanceAfter)}.`
              : "This invoice is now paid."}
            {payment.excessAmount > 0 && ` ${money(payment.excessAmount)} kept as credit.`}
          </>
        }
        actions={
          <>
            {can("finance.payments.read") && (
              <Button variant="primary" icon={<Printer />} loading={printing} onClick={() => void print()}>
                Print receipt
              </Button>
            )}
            {moreOpen && <Button onClick={onAnother}>Collect another invoice</Button>}
            <Button onClick={onNext}>Next student</Button>
          </>
        }
      />
    </Card>
  );
}
