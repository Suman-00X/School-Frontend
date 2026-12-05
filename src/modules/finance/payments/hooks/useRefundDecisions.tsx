import { useState } from "react";
import { useApiMutation, useMoney } from "@/common/hooks";
import { useConfirm, useToast } from "@/common/ui";
import { ReasonDialog } from "../../shared/components/ReasonDialog";
import { methodLabel, studentLabel } from "../../shared/api/records";
import { approveRefund, rejectRefund, type Refund } from "../api/refunds";

/* Approve (pays the money back now) or reject a request; both need finance.payments.approveRefund */
export function useRefundDecisions() {
  const toast = useToast();
  const confirm = useConfirm();
  const money = useMoney();
  const approve = useApiMutation(approveRefund, { invalidate: ["/finance/"] });
  const reject = useApiMutation(rejectRefund, { invalidate: ["/finance/"] });
  const [rejecting, setRejecting] = useState<Refund | null>(null);

  const askApprove = async (r: Refund) => {
    const ok = await confirm({
      title: `Approve the refund of ${money(r.amount)}?`,
      message: `Money will be paid back now to ${studentLabel(r.student)}'s family (${methodLabel(r.method)}), and a refund number is given.`,
      confirmLabel: "Approve and pay back",
      tone: "primary"
    });
    if (ok) approve.mutate(r.id, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };

  const rejectDialog = (
    <ReasonDialog
      open={!!rejecting}
      onClose={() => setRejecting(null)}
      title={rejecting ? `Reject the refund of ${money(rejecting.amount)}?` : "Reject"}
      message="No money is paid back. The person who asked sees your reason."
      label="Why is it rejected?"
      confirmLabel="Reject request"
      onSubmit={async ({ reason }) => {
        if (!rejecting) return;
        const res = await reject.mutateAsync({ refundId: rejecting.id, reason });
        toast.success(res.message);
      }}
    />
  );

  return { askApprove, askReject: setRejecting, approving: approve.isPending ? approve.variables : null, rejectDialog };
}
