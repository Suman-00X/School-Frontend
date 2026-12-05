import { useState } from "react";
import { Link } from "react-router-dom";
import { Ban, Download, Undo2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation, useMoney } from "@/common/hooks";
import {
  Alert,
  Button,
  DataTable,
  DescriptionList,
  Drawer,
  EmptyState,
  ErrorState,
  SkeletonBlock,
  useToast
} from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import { UserName } from "../../shared";
import { Amount, InvoiceStatus, PaymentStatus, RefundStatus } from "../../shared/components/FinanceStatus";
import { actorName, methodLabel, studentLabel } from "../../shared/api/records";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import { downloadReceipt, refundable, usePayment, voidable, voidPayment } from "../api/payments";
import { useRefunds } from "../api/refunds";
import { ReasonDialog } from "../../shared/components/ReasonDialog";
import { RefundPaymentDialog } from "./RefundPaymentDialog";

/* FI-09 payment drawer: the payment, its invoice, its refunds; receipt and refund actions */
export function PaymentDrawer({ paymentId, onClose }: { paymentId: string | null; onClose: () => void }) {
  const { can } = useAuth();
  const toast = useToast();
  const money = useMoney();
  const payment = usePayment(paymentId);
  const refunds = useRefunds({ paymentId: paymentId ?? undefined, limit: 100 }, { enabled: !!paymentId });
  const [refunding, setRefunding] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [printing, setPrinting] = useState(false);
  const undo = useApiMutation(voidPayment, { invalidate: ["/finance/"] });
  const p = payment.data;

  const canRefund = !!p && can("finance.payments.refund") && p.status === "SUCCEEDED" && refundable(p) > 0;
  /* A counter payment recorded by mistake (an online one is refunded instead) */
  const canVoid = !!p && can("finance.payments.void") && voidable(p);
  const hasReceipt = !!p && (p.status === "SUCCEEDED" || p.status === "VOIDED");
  const print = async () => {
    if (!p) return;
    setPrinting(true);
    try {
      await downloadReceipt(p);
    } catch (e) {
      toast.error(e);
    } finally {
      setPrinting(false);
    }
  };

  return (
    <Drawer
      open={!!paymentId}
      onClose={onClose}
      title={p?.receiptNumber ? `Receipt ${p.receiptNumber}` : "Payment"}
      subtitle={p ? `${money(p.amount)} · ${methodLabel(p.method)} · ${studentLabel(p.student)}` : " "}
      footer={
        <>
          {canVoid && (
            <Button variant="danger" icon={<Ban />} onClick={() => setVoiding(true)}>
              Void
            </Button>
          )}
          {canRefund && (
            <Button icon={<Undo2 />} onClick={() => setRefunding(true)}>
              Refund
            </Button>
          )}
          <Button
            variant="primary"
            icon={<Download />}
            loading={printing}
            disabled={!hasReceipt}
            onClick={() => void print()}
          >
            Receipt PDF
          </Button>
        </>
      }
      footerStatus={p && !hasReceipt ? "Receipts are available only for successful payments" : undefined}
    >
      {payment.error ? (
        <ErrorState error={payment.error} onRetry={() => void payment.refetch()} />
      ) : !p ? (
        <SkeletonBlock lines={10} />
      ) : (
        <div className="stack">
          {p.reviewReason && p.status !== "SUCCEEDED" && (
            <Alert tone="danger" title="Needs review: not recorded as paid">
              {p.reviewReason}. Check it in the payment gateway's dashboard (refund it there, or ask the family to pay
              the rest).
            </Alert>
          )}
          <DescriptionList
            items={[
              { label: "Status", value: <PaymentStatus status={p.status} /> },
              { label: "Paid on", value: formatDateTime(p.paidAt ?? p.createdAt) },
              {
                label: "Student",
                value: p.student ? <Link to={OPS_PATHS.student(p.studentId)}>{studentLabel(p.student)}</Link> : null
              },
              { label: "Admission no.", value: p.student?.admissionNumber },
              { label: "Amount", value: money(p.amount) },
              { label: "Method", value: methodLabel(p.method) },
              { label: "Reference", value: p.reference },
              { label: "Received by", value: <UserName id={p.receivedBy} name={p.receivedByName} /> },
              { label: "Invoice balance after", value: p.balanceAfter === null ? null : money(p.balanceAfter) },
              {
                label: "Kept as credit",
                value: p.excessAmount ? money(p.excessAmount) : null,
                hidden: !p.excessAmount
              },
              {
                label: "Refunded",
                value: p.refundedAmount ? money(p.refundedAmount) : null,
                hidden: !p.refundedAmount
              },
              { label: "Notes", value: p.notes, wide: true, hidden: !p.notes },
              { label: "Why dated earlier", value: p.backdateReason, wide: true, hidden: !p.backdateReason },
              { label: "Voided", value: p.voidedAt ? formatDateTime(p.voidedAt) : null, hidden: !p.voidedAt },
              {
                label: "Voided by",
                value: <UserName id={p.voidedBy ?? null} name={p.voidedByName ?? null} />,
                hidden: !p.voidedAt
              },
              { label: "Why voided", value: p.voidReason, wide: true, hidden: !p.voidReason },
              { label: "Gateway", value: p.gatewayProvider, hidden: !p.gatewayProvider },
              {
                label: "Gateway order",
                value: p.gatewayOrderId && <span className="mono">{p.gatewayOrderId}</span>,
                hidden: !p.gatewayOrderId
              },
              {
                label: "Gateway payment",
                value: p.gatewayPaymentId && <span className="mono">{p.gatewayPaymentId}</span>,
                hidden: !p.gatewayPaymentId
              }
            ]}
          />
          {p.invoice && (
            <div className="stack-sm">
              <div className="section-title">Invoice</div>
              <DescriptionList
                items={[
                  {
                    label: "Invoice",
                    value: (
                      <Link to={OPS_PATHS.invoice(p.invoice.id)} className="mono">
                        {p.invoice.invoiceNumber}
                      </Link>
                    )
                  },
                  { label: "Status", value: <InvoiceStatus status={p.invoice.status} /> },
                  { label: "Total", value: money(p.invoice.total) },
                  { label: "Paid", value: money(p.invoice.amountPaid) },
                  { label: "Balance", value: money(p.invoice.balance) }
                ]}
              />
            </div>
          )}
          <div className="stack-sm">
            <div className="section-title">Refunds</div>
            <div className="table-shell">
              <DataTable
                rows={refunds.rows}
                rowKey={r => r.id}
                loading={refunds.isLoading}
                error={refunds.error}
                rowHref={r => OPS_PATHS.refund(r.id)}
                columns={[
                  {
                    key: "refundNumber",
                    header: "Refund",
                    render: r => <span className="mono nowrap">{r.refundNumber ?? "Request"}</span>
                  },
                  {
                    key: "amount",
                    header: "Amount",
                    align: "right",
                    render: r => <Amount value={r.amount} format={money} />
                  },
                  { key: "method", header: "Method", render: r => methodLabel(r.method) },
                  { key: "status", header: "Status", render: r => <RefundStatus status={r.status} /> },
                  {
                    key: "who",
                    header: "Requested by",
                    render: r => actorName(r.requester) || <span className="muted">Gateway</span>
                  }
                ]}
                empty={<EmptyState title="No refunds of this payment." />}
              />
            </div>
          </div>
        </div>
      )}
      {p && <RefundPaymentDialog payment={p} open={refunding} onClose={() => setRefunding(false)} />}
      {p && (
        <ReasonDialog
          open={voiding}
          onClose={() => setVoiding(false)}
          title={`Void receipt ${p.receiptNumber ?? ""}`}
          message={
            <>
              For a payment recorded by mistake (keyed twice, wrong invoice, a cheque that bounced). {money(p.amount)}{" "}
              becomes due on {p.invoice?.invoiceNumber ?? "the invoice"} again, the receipt is marked VOID and the books
              are reversed today. Money that was received and goes back to the family is a refund instead.
            </>
          }
          hint="Kept with the payment and in the activity log"
          confirmLabel="Void payment"
          onSubmit={async ({ reason }) => {
            const res = await undo.mutateAsync({ paymentId: p.id, reason });
            toast.success(res.message);
          }}
        />
      )}
    </Drawer>
  );
}
