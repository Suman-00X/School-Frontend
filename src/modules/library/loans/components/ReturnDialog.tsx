import { useState, type FormEvent } from "react";
import { BookCheck } from "lucide-react";
import { useForm, useMoney } from "@/common/hooks";
import { Button, DescriptionList, Dialog, Textarea } from "@/common/ui";
import { formatDate, plural } from "@/common/utils/format";
import type { Loan, ReturnCondition } from "../../shared/api/types";
import { isMoney } from "../../shared/utils/labels";
import { useReturn } from "../api/loans";
import { useReturnCheck } from "../hooks/useReturnCheck";
import { useReturnToasts } from "../hooks/useReturnToasts";
import { ConditionFields } from "./ConditionFields";

function LoanSummary({ loan }: { loan: Loan }) {
  const money = useMoney();
  return (
    <DescriptionList
      columns={2}
      items={[
        { label: "Borrower", value: loan.borrower.name },
        { label: "Copy", value: <span className="mono">{loan.copy.accessionNumber}</span> },
        {
          label: "Due",
          value: (
            <span className={loan.isOverdue ? "text-danger" : undefined}>
              {formatDate(loan.dueDate)}
              {loan.isOverdue && ` · ${plural(loan.daysOverdue, "day")} late`}
            </span>
          )
        },
        { label: "Fine so far", value: loan.fineOutstanding ? money(loan.fineOutstanding) : "None" }
      ]}
    />
  );
}

/* Return a loan: its condition (good, damaged, lost), a damage charge and notes */
export function ReturnDialog({
  loan,
  onClose,
  onDone
}: {
  loan: Loan | null;
  onClose: () => void;
  onDone: (l: Loan, message: string) => void;
}) {
  const ret = useReturn();
  const say = useReturnToasts();
  const check = useReturnCheck();
  const [condition, setCondition] = useState<ReturnCondition>("OK");
  const form = useForm({ damageCharge: "", notes: "" });

  /* A newly opened loan starts from a clean form (adjusted while rendering, see "storing
     information from previous renders" in the React docs) */
  const [shownId, setShownId] = useState<string | undefined>(undefined);
  if (loan?.id !== shownId) {
    setShownId(loan?.id);
    if (loan) {
      setCondition("OK");
      form.reset();
    }
  }

  if (!loan) return null;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const charge = form.values.damageCharge.trim();
    if (condition === "DAMAGED" && charge && (!isMoney(charge) || Number(charge) <= 0))
      return form.setErrors({ damageCharge: "must be an amount above 0" });
    form.setFormError(null);
    if (!(await check(loan, condition, charge))) return;
    ret.mutate(
      {
        id: loan.id,
        condition,
        ...(condition === "DAMAGED" && charge ? { damageCharge: Number(charge) } : {}),
        ...(form.values.notes.trim() ? { notes: form.values.notes.trim() } : {})
      },
      {
        onSuccess: res => {
          say(res.data, res.message);
          onDone(res.data, res.message);
        },
        onError: err => form.setServerErrors(err)
      }
    );
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Return ${loan.book.title}`}
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            form="return-form"
            variant={condition === "LOST" ? "danger" : "primary"}
            loading={ret.isPending}
            icon={<BookCheck />}
          >
            {condition === "LOST" ? "Record as lost" : "Return"}
          </Button>
        </>
      }
    >
      <form id="return-form" className="stack" onSubmit={e => void submit(e)} noValidate>
        <LoanSummary loan={loan} />
        <ConditionFields
          condition={condition}
          onCondition={setCondition}
          damageCharge={form.values.damageCharge}
          onDamageCharge={v => form.set("damageCharge", v)}
          damageError={form.errors.damageCharge}
        />
        <Textarea label="Notes" rows={2} maxLength={500} {...form.text("notes")} />
      </form>
    </Dialog>
  );
}
