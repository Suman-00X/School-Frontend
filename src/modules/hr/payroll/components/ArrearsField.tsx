import { isApiError } from "@/common/api";
import { useMoney } from "@/common/hooks";
import { Checkbox, Field, Select } from "@/common/ui";
import { monthLabel } from "@/common/utils/format";
import { addMonths } from "@/common/utils/dates";
import { monthRange } from "../../shared/utils/format";
import type { ArrearsPreview } from "../api/payroll";

/* B13: a revision from the first open month may also pay arrears for finalized months (from a
   chosen month up to the last finalized one). The server's dry run works them out from the
   issued payslips; this shows its working. */
export function ArrearsField({
  closed,
  checked,
  from,
  error,
  preview,
  onCheck,
  onFrom
}: {
  /* The last finalized month: arrears run up to it */
  closed: string;
  checked: boolean;
  from: string;
  error?: string;
  preview: { isFetching: boolean; error: unknown; data?: { arrears: ArrearsPreview | null } };
  onCheck: (checked: boolean) => void;
  onFrom: (month: string) => void;
}) {
  const months = monthRange(addMonths(closed, -11), closed);
  return (
    <Field
      label="Arrears"
      hint="Finalized payslips stay as issued. The next payroll run pays, once, what each finalized month would have paid more under this salary, with the same days and loss of pay as its payslip."
      error={error}
    >
      <div className="stack-sm">
        <Checkbox
          label={`Pay arrears for finalized months, up to ${monthLabel(closed)}`}
          checked={checked}
          onChange={e => onCheck(e.target.checked)}
        />
        {checked && (
          <>
            <Select
              label="Pay arrears from"
              className="select-sm"
              value={from}
              options={months.map(m => ({ value: m, label: monthLabel(m) }))}
              onChange={e => onFrom(e.target.value)}
            />
            <ArrearsWorking loading={preview.isFetching} error={preview.error} data={preview.data?.arrears ?? null} />
          </>
        )}
      </div>
    </Field>
  );
}

/* Month by month: gross due under the new salary less gross paid; extra deductions (PF on the
   raise) come off the total */
function ArrearsWorking({ loading, error, data }: { loading: boolean; error: unknown; data: ArrearsPreview | null }) {
  const money = useMoney({ missingAsZero: true });
  if (error)
    return (
      <div className="small" style={{ color: "var(--danger-text)" }}>
        {isApiError(error) ? error.message : "Could not work out the arrears"}
      </div>
    );
  if (!data)
    return (
      <div className="small muted">{loading ? "Working out the arrears…" : "Enter the salary to see the arrears"}</div>
    );
  return (
    <table className="hr-lines" aria-live="polite">
      <tbody>
        {data.months.map(m => (
          <tr key={m.month}>
            <td>
              {monthLabel(m.month)}
              <span className="small muted">
                {" "}
                ({money(m.dueGross)} due − {money(m.paidGross)} paid)
              </span>
            </td>
            <td>{money(Math.round((m.dueGross - m.paidGross) * 100) / 100)}</td>
          </tr>
        ))}
        {data.deduction > 0 && (
          <tr>
            <td>Extra deductions for those months</td>
            <td>−{money(data.deduction)}</td>
          </tr>
        )}
        <tr className="is-total">
          <td>Arrears {data.label}, paid with the next payroll run</td>
          <td>{money(data.amount)}</td>
        </tr>
      </tbody>
    </table>
  );
}
