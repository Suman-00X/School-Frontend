import { useState, type FormEvent } from "react";
import { Ban } from "lucide-react";
import { useForm, useSchoolCurrency, useMoney } from "@/common/hooks";
import { Button, Dialog, TextInput, Textarea, useConfirm, useToast } from "@/common/ui";
import type { Loan } from "../../shared/api/types";
import { isMoney } from "../../shared/utils/labels";
import { useWaiveFine } from "../api/loans";

/* Waive a loan's fine (an amount, or everything owed so far), with a reason */
export function WaiveFineDialog({
  loan,
  onClose,
  onDone
}: {
  loan: Loan | null;
  onClose: () => void;
  onDone: (l: Loan, message: string) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const money = useMoney();
  const currency = useSchoolCurrency();
  const waive = useWaiveFine();
  const form = useForm({ amount: "", reason: "" });

  /* A newly opened loan starts from a clean form (adjusted while rendering, see "storing
     information from previous renders" in the React docs) */
  const [shownId, setShownId] = useState<string | undefined>(undefined);
  if (loan?.id !== shownId) {
    setShownId(loan?.id);
    if (loan) form.reset();
  }

  if (!loan) return null;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = form.values.amount.trim();
    const errs: Record<string, string> = {};
    if (amount && (!isMoney(amount) || Number(amount) <= 0)) errs.amount = "must be an amount above 0, or blank";
    else if (amount && Number(amount) > loan.fineOutstanding)
      errs.amount = `must be at most ${money(loan.fineOutstanding)}`;
    if (!form.values.reason.trim()) errs.reason = "Say why the fine is waived";
    form.setErrors(errs);
    if (Object.keys(errs).length) return;
    const what = amount ? money(Number(amount)) : `everything owed so far (${money(loan.fineOutstanding)})`;
    const ok = await confirm({
      title: `Waive ${amount ? money(Number(amount)) : "the fine"} for ${loan.borrower.name}?`,
      message: `${what} on ${loan.book.title} will no longer be owed. This can't be undone.`,
      confirmLabel: "Waive"
    });
    if (!ok) return;
    form.setFormError(null);
    waive.mutate(
      { id: loan.id, reason: form.values.reason.trim(), ...(amount ? { amount: Number(amount) } : {}) },
      {
        onSuccess: res => {
          toast.success(res.message);
          onDone(res.data.loan, res.message);
        },
        onError: err => form.setServerErrors(err)
      }
    );
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Waive a fine for ${loan.borrower.name}`}
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="waive-form" variant="danger" loading={waive.isPending} icon={<Ban />}>
            Waive
          </Button>
        </>
      }
    >
      <form id="waive-form" className="stack" onSubmit={e => void submit(e)} noValidate>
        <p className="muted">
          {loan.book.title} · {money(loan.fineOutstanding)} outstanding
          {loan.status === "ISSUED" ? " so far; days still to come can add to it" : ""}.
        </p>
        <TextInput
          label={`Amount (${currency})`}
          autoFocus
          inputMode="decimal"
          placeholder="Everything owed so far"
          {...form.text("amount")}
          hint="Blank waives the whole fine so far"
        />
        <Textarea
          label="Reason"
          required
          rows={2}
          maxLength={500}
          {...form.text("reason")}
          placeholder="e.g. Book returned late because of illness"
        />
      </form>
    </Dialog>
  );
}
