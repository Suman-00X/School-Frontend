import { useState, type FormEvent } from "react";
import { SearchCheck } from "lucide-react";
import { useForm } from "@/common/hooks";
import { Button, Dialog, Textarea, useToast } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import type { Loan } from "../../shared/api/types";
import { useRecordFound } from "../api/loans";

/* A lost copy was found: it goes back into circulation */
export function RecordFoundDialog({
  loan,
  onClose,
  onDone
}: {
  loan: Loan | null;
  onClose: () => void;
  onDone: (l: Loan, message: string) => void;
}) {
  const toast = useToast();
  const found = useRecordFound();
  const form = useForm({ notes: "" });

  /* A newly opened loan starts from a clean form (adjusted while rendering, see "storing
     information from previous renders" in the React docs) */
  const [shownId, setShownId] = useState<string | undefined>(undefined);
  if (loan?.id !== shownId) {
    setShownId(loan?.id);
    if (loan) form.reset();
  }

  if (!loan) return null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.setFormError(null);
    found.mutate(
      { id: loan.id, notes: form.values.notes.trim() || undefined },
      {
        onSuccess: res => {
          toast.success(res.message);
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
      title={`${loan.book.title} was found`}
      footerStatus={form.formError}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="found-form" variant="primary" loading={found.isPending} icon={<SearchCheck />}>
            Record found
          </Button>
        </>
      }
    >
      <form id="found-form" className="stack" onSubmit={submit} noValidate>
        <p className="muted">
          Copy {loan.copy.accessionNumber}, lost by {loan.borrower.name} on {formatDate(loan.lostOn)}, goes back into
          circulation. If it is back within the library's refund period, the replacement charge is reversed; anything
          already paid beyond what is still owed becomes library credit.
        </p>
        <Textarea label="Notes" rows={2} maxLength={500} autoFocus {...form.text("notes")} />
      </form>
    </Dialog>
  );
}
