import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { isApiError } from "@/common/api";
import { Button, Dialog, MultiSelect, Select, TextInput, Textarea, useToast } from "@/common/ui";
import { todayIso } from "@/common/utils/format";
import { useMoney } from "@/common/hooks";
import { useStudentSearch } from "@/modules/users";
import { useFeeHeadOptions } from "../../fee-heads";
import { MoneyInput, hasTooManyDecimals, parseAmount } from "../../shared";
import { chargeStudents, useInvoiceMutation } from "../api/invoices";

type Line = { key: number; feeHeadId: string; amount: string; description: string };

/* FI-07 · Ad hoc charges (AUD-032): an admission fee, a uniform, a fine. Each chosen student
   gets one invoice with these lines, due on the date given. */
export function ChargeStudentsDialog({ onClose, studentId }: { onClose: () => void; studentId?: string }) {
  const toast = useToast();
  const money = useMoney();
  const heads = useFeeHeadOptions();
  const [studentIds, setStudentIds] = useState<string[]>(studentId ? [studentId] : []);
  const students = useStudentSearch(studentIds);
  const [lines, setLines] = useState<Line[]>([{ key: 1, feeHeadId: "", amount: "", description: "" }]);
  const [dueDate, setDueDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const charge = useInvoiceMutation(chargeStudents);

  const total = useMemo(() => lines.reduce((sum, l) => sum + (parseAmount(l.amount) ?? 0), 0), [lines]);
  const setLine = (key: number, changes: Partial<Line>) =>
    setLines(ls => ls.map(l => (l.key === key ? { ...l, ...changes } : l)));

  const submit = () => {
    setError(null);
    setFieldErrors({});
    if (!studentIds.length) return setError("Choose at least one student.");
    const bad = lines.findIndex(l => !l.feeHeadId || !parseAmount(l.amount) || hasTooManyDecimals(l.amount));
    if (bad >= 0) return setError(`Line ${bad + 1} needs a fee head and an amount above 0 (two decimals at most).`);
    charge.mutate(
      {
        studentIds,
        dueDate,
        lines: lines.map(l => ({
          feeHeadId: l.feeHeadId,
          amount: parseAmount(l.amount) as number,
          description: l.description.trim() || undefined
        })),
        notes: notes.trim() || undefined,
        idempotencyKey
      },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: err => {
          if (isApiError(err) && err.isValidation) {
            const map: Record<string, string> = {};
            for (const d of err.details) if (d.field && !map[d.field]) map[d.field] = d.message;
            setFieldErrors(map);
            setError("Please correct the highlighted fields.");
          } else setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");
        }
      }
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Charge students"
      wide
      footerStatus={error}
      footer={
        <>
          <Button onClick={onClose} disabled={charge.isPending}>
            Cancel
          </Button>
          <Button variant="primary" loading={charge.isPending} onClick={submit}>
            Issue {studentIds.length > 1 ? `${studentIds.length} invoices` : "invoice"} ·{" "}
            {money(total * Math.max(studentIds.length, 1))}
          </Button>
        </>
      }
    >
      <div className="stack">
        <MultiSelect
          label="Students"
          value={studentIds}
          onChange={setStudentIds}
          options={students.options}
          onSearch={students.onSearch}
          placeholder={students.allowed ? "Search by name or admission number" : "You can't list students"}
          disabled={!students.allowed}
          noun="students"
          required
          error={fieldErrors.studentIds}
          hint="Each student gets one invoice with the lines below."
        />
        <div className="stack-sm">
          {lines.map((l, i) => (
            <div key={l.key} className="charge-line">
              <Select
                label={i === 0 ? "Fee head" : undefined}
                aria-label={`Fee head of line ${i + 1}`}
                value={l.feeHeadId}
                onChange={e => setLine(l.key, { feeHeadId: e.target.value })}
                options={heads.options}
                placeholder="Pick a fee head"
                error={fieldErrors[`lines.${i}.feeHeadId`]}
              />
              <MoneyInput
                label={i === 0 ? "Amount" : undefined}
                aria-label={`Amount of line ${i + 1}`}
                value={l.amount}
                onChange={e => setLine(l.key, { amount: e.target.value })}
                error={fieldErrors[`lines.${i}.amount`]}
              />
              <TextInput
                label={i === 0 ? "Description" : undefined}
                aria-label={`Description of line ${i + 1}`}
                value={l.description}
                onChange={e => setLine(l.key, { description: e.target.value })}
                placeholder="Default: the fee head's name"
                maxLength={200}
              />
              <Button
                variant="ghost"
                icon={<Trash2 />}
                aria-label={`Remove line ${i + 1}`}
                title="Remove this line"
                disabled={lines.length === 1}
                onClick={() => setLines(ls => ls.filter(x => x.key !== l.key))}
                style={{ marginTop: i === 0 ? 22 : 0 }}
              />
            </div>
          ))}
          <div>
            <Button
              size="sm"
              icon={<Plus />}
              disabled={lines.length >= 20}
              onClick={() =>
                setLines(ls => [
                  ...ls,
                  { key: Math.max(...ls.map(x => x.key)) + 1, feeHeadId: "", amount: "", description: "" }
                ])
              }
            >
              Add a line
            </Button>
          </div>
        </div>
        <div className="form-grid">
          <TextInput
            type="date"
            label="Due on"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            required
            error={fieldErrors.dueDate}
          />
          <Textarea
            label="Notes"
            fieldClassName="span-2"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            maxLength={500}
            hint="Printed on each invoice"
          />
        </div>
      </div>
    </Dialog>
  );
}
