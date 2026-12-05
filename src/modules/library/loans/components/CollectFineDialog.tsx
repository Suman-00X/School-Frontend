import { useState, type FormEvent } from "react";
import { HandCoins } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useForm, useSchoolCurrency, useMoney } from "@/common/hooks";
import { Button, Dialog, Field, RadioGroup, TextInput, useToast } from "@/common/ui";
import type { FineMethod, Loan } from "../../shared/api/types";
import { FINE_METHOD_LABELS, isMoney } from "../../shared/utils/labels";
import { useAccount, usePayFine } from "../api/loans";

/* Collect a loan's fine (in part or in full), by cash, UPI, card or library credit */
export function CollectFineDialog({
  loan,
  onClose,
  onDone
}: {
  loan: Loan | null;
  onClose: () => void;
  onDone: (l: Loan, message: string) => void;
}) {
  const { can } = useAuth();
  const toast = useToast();
  const money = useMoney();
  const currency = useSchoolCurrency();
  const pay = usePayFine();
  const account = useAccount(loan?.borrowerUserId ?? null, !!loan && can("library.loans.read"));
  const [method, setMethod] = useState<FineMethod>("CASH");
  const form = useForm({ amount: "", reference: "" });
  const credit = account.data?.credit ?? 0;

  /* A newly opened loan starts from a clean form (adjusted while rendering, see "storing
     information from previous renders" in the React docs) */
  const [shownId, setShownId] = useState<string | undefined>(undefined);
  if (loan?.id !== shownId) {
    setShownId(loan?.id);
    if (loan) {
      setMethod("CASH");
      form.reset({ amount: String(loan.fineOutstanding), reference: "" });
    }
  }

  if (!loan) return null;
  const methods: FineMethod[] = credit > 0 ? ["CASH", "UPI", "CARD", "LIBRARY_CREDIT"] : ["CASH", "UPI", "CARD"];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const amount = form.values.amount.trim();
    if (!isMoney(amount) || Number(amount) <= 0) return form.setErrors({ amount: "must be an amount above 0" });
    if (Number(amount) > loan.fineOutstanding)
      return form.setErrors({ amount: `must be at most ${money(loan.fineOutstanding)}` });
    form.setFormError(null);
    pay.mutate(
      {
        id: loan.id,
        amount: Number(amount),
        method,
        ...(form.values.reference.trim() ? { reference: form.values.reference.trim() } : {})
      },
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
      title={`Collect a fine from ${loan.borrower.name}`}
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="pay-form" variant="primary" loading={pay.isPending} icon={<HandCoins />}>
            Collect
          </Button>
        </>
      }
    >
      <form id="pay-form" className="stack" onSubmit={submit} noValidate>
        <p className="muted">
          {loan.book.title} · {money(loan.fineOutstanding)} outstanding
          {loan.status === "ISSUED" && !loan.fineIsFinal
            ? " so far (the book is still out; the fine can be paid now)"
            : ""}
          .
        </p>
        <div className="form-grid">
          <TextInput
            label={`Amount (${currency})`}
            required
            autoFocus
            inputMode="decimal"
            {...form.text("amount")}
            hint="May be less than what is owed"
          />
          <TextInput
            label="Reference"
            maxLength={100}
            {...form.text("reference")}
            disabled={method === "CASH" || method === "LIBRARY_CREDIT"}
            hint={method === "UPI" || method === "CARD" ? "Transaction id, optional" : "For UPI and card payments"}
          />
        </div>
        <Field
          label="Paid by"
          hint={credit > 0 ? `${money(credit)} library credit available` : "No library credit on this account"}
        >
          <RadioGroup<FineMethod>
            aria-label="Paid by"
            value={method}
            onChange={setMethod}
            options={methods.map(m => ({ value: m, label: FINE_METHOD_LABELS[m] }))}
          />
        </Field>
      </form>
    </Dialog>
  );
}
