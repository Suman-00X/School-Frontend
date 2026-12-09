import { HandCoins } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiMutation, useForm, useIdempotencyKey, useMoney } from "@/common/hooks";
import { Button, Card, Field, TextInput, Textarea, useConfirm } from "@/common/ui";
import { formatDate, plural, todayIso } from "@/common/utils/format";
import { MoneyInput, hasTooManyDecimals, parseAmount } from "../../shared";
import { METHOD_LABELS, OFFLINE_METHODS, needsReference, type OfflineMethod } from "../../shared/api/records";
import type { Invoice } from "../../invoices/api/invoices";
import { duplicateOf, recordPayment, type OfflinePaymentInput, type Payment } from "../api/payments";
import { usePaymentDateWindow } from "../api/financeSettings";

const REFERENCE_HINTS: Record<OfflineMethod, string> = {
  CASH: "Not needed for cash",
  CHEQUE: "Cheque number",
  UPI: "UPI transaction id",
  CARD: "Card slip or POS reference",
  BANK_TRANSFER: "UTR or bank reference"
};

/* FI-08 · Taking a payment against the picked invoice */
export function CounterCollectCard({
  invoice,
  onDone
}: {
  invoice: Invoice | null;
  onDone: (p: Payment, message: string) => void;
}) {
  const money = useMoney();
  const { me } = useAuth();
  const dates = usePaymentDateWindow();
  const form = useForm({
    amount: invoice ? String(invoice.balance) : "",
    method: "CASH" as OfflineMethod,
    reference: "",
    paidAt: dates?.today ?? todayIso(),
    backdateReason: "",
    notes: ""
  });
  const record = useApiMutation(recordPayment, { invalidate: ["/finance/"] });
  const keyFor = useIdempotencyKey();
  const confirm = useConfirm();
  const method = form.values.method;

  /* One Idempotency-Key per submission: pressing again after a timeout sends the same key and
     gets the first payment back. A payment that repeats one just recorded is confirmed first. */
  const send = (body: OfflinePaymentInput) =>
    record.mutate(
      { ...body, idempotencyKey: keyFor(body) },
      {
        onSuccess: res => onDone(res.data, res.message),
        onError: async err => {
          const earlier = duplicateOf(err);
          if (!earlier) return form.setServerErrors(err);
          const ok = await confirm({
            title: "Record this payment again?",
            message: `${money(earlier.amount)} by ${METHOD_LABELS[earlier.method as OfflineMethod] ?? earlier.method} was already recorded on this invoice (receipt ${earlier.receiptNumber}). Record it only if the family really paid twice.`,
            confirmLabel: "Record another payment",
            tone: "primary",
            focusCancel: true
          });
          if (ok) send({ ...body, confirmDuplicate: true });
          else form.setFormError(err instanceof Error ? err.message : null);
        }
      }
    );

  /* The dates the payment may carry, at the school: never in the future or before the invoice
     was issued; at most the back-dating window back, except for an administrator with a reason */
  const isAdmin = me?.role === "ADMIN";
  const latest = dates?.today ?? todayIso();
  const windowStart = dates && invoice && dates.earliest > invoice.issueDate ? dates.earliest : invoice?.issueDate;
  const earliest = isAdmin ? invoice?.issueDate : windowStart;
  const needsReason = isAdmin && !!dates && !!form.values.paidAt && form.values.paidAt < dates.earliest;

  const submit = () => {
    if (!invoice) return;
    const amount = parseAmount(form.values.amount);
    const errors: Record<string, string> = {};
    const paidAt = form.values.paidAt;
    if (paidAt && paidAt > latest) errors.paidAt = "Not in the future";
    else if (paidAt && earliest && paidAt < earliest)
      errors.paidAt =
        paidAt < invoice.issueDate
          ? `Not before the invoice was issued (${formatDate(invoice.issueDate)})`
          : `At most ${plural(dates?.days ?? 0, "day")} back; an administrator can record an older date`;
    if (needsReason && !form.values.backdateReason.trim())
      errors.backdateReason = "Say why the payment is dated this far back";
    if (amount === null || amount <= 0) errors.amount = "Enter the amount received";
    else if (hasTooManyDecimals(form.values.amount)) errors.amount = "At most 2 decimals";
    else if (amount > invoice.balance) errors.amount = `At most the balance, ${money(invoice.balance)}`;
    if (needsReference(method) && !form.values.reference.trim())
      errors.reference = `Enter the ${REFERENCE_HINTS[method].toLowerCase()}`;
    if (Object.keys(errors).length) {
      form.setErrors(errors);
      return;
    }
    send({
      invoiceId: invoice.id,
      amount: amount!,
      method,
      reference: method === "CASH" ? undefined : form.values.reference.trim(),
      paidAt: form.values.paidAt || undefined,
      backdateReason: needsReason ? form.values.backdateReason.trim() : undefined,
      notes: form.values.notes.trim() || undefined
    });
  };

  const disabled = !invoice;
  return (
    <Card
      title={invoice ? `Collect for ${invoice.invoiceNumber}` : "Collect"}
      subtitle={
        invoice
          ? `Balance ${money(invoice.balance)} · due ${formatDate(invoice.dueDate)}`
          : "Pick an open invoice first."
      }
    >
      {/* The page checks the fields itself and names what is wrong (the browser's own bubbles would
         stop the submit first, without the balance check) */}
      <form
        className="stack"
        noValidate
        onSubmit={e => {
          e.preventDefault();
          submit();
        }}
      >
        <MoneyInput
          label="Amount received"
          required
          disabled={disabled}
          value={form.values.amount}
          error={form.errors.amount}
          hint="Less than the balance for a part payment"
          onChange={e => form.set("amount", e.target.value)}
        />
        <Field label="Method" required>
          <div className="segmented" role="group" aria-label="Payment method">
            {OFFLINE_METHODS.map(m => (
              <button
                key={m}
                type="button"
                aria-pressed={m === method}
                disabled={disabled}
                onClick={() => form.set("method", m)}
              >
                {METHOD_LABELS[m]}
              </button>
            ))}
          </div>
        </Field>
        <TextInput
          label="Reference"
          required={needsReference(method)}
          disabled={disabled || method === "CASH"}
          value={method === "CASH" ? "" : form.values.reference}
          error={form.errors.reference}
          hint={REFERENCE_HINTS[method]}
          maxLength={100}
          onChange={e => form.set("reference", e.target.value)}
        />
        <TextInput
          type="date"
          label="Paid on"
          disabled={disabled}
          min={earliest}
          max={latest}
          hint={dates && (dates.days ? `Today, or up to ${plural(dates.days, "day")} back` : "Today")}
          {...form.text("paidAt")}
        />
        {needsReason && (
          <Textarea
            label="Why this older date"
            required
            rows={2}
            maxLength={500}
            hint={`Before ${formatDate(dates!.earliest)}: kept with the payment and in the activity log`}
            {...form.text("backdateReason")}
          />
        )}
        <Textarea label="Notes" disabled={disabled} rows={2} maxLength={500} {...form.text("notes")} />
        <div className="row-between" style={{ flexWrap: "nowrap", gap: 12 }}>
          <div
            className="footer-status"
            role={form.formError ? "alert" : undefined}
            title={form.formError ?? undefined}
          >
            {form.formError}
          </div>
          <Button type="submit" variant="primary" icon={<HandCoins />} disabled={disabled} loading={record.isPending}>
            Record payment
          </Button>
        </div>
      </form>
    </Card>
  );
}
