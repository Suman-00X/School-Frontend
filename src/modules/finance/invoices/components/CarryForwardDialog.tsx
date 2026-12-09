import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRightLeft, CheckCircle2 } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { Alert, Button, DataTable, Dialog, EmptyState, Kpi, Select, TextInput, useToast } from "@/common/ui";
import { formatDate, plural } from "@/common/utils/format";
import { useMoney } from "@/common/hooks";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import { carryForward, useInvoiceMutation, type CarryForwardResult } from "../api/invoices";

/* FI-07 · Year end (AUD-032): each student's unpaid balances of one year move into one
   "Previous dues" invoice of a later year, linked to the old invoices. A dry run lists what
   would move first; cancelling an arrears invoice undoes it for that student. */
export function CarryForwardDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const money = useMoney();
  const navigate = useNavigate();
  const { years, current } = useAcademicYear();
  const sorted = useMemo(() => [...years].sort((a, b) => a.startDate.localeCompare(b.startDate)), [years]);
  const before = sorted.filter(y => current && y.startDate < current.startDate);
  const [fromId, setFromId] = useState(before.at(-1)?.id ?? "");
  const [toId, setToId] = useState(current?.id ?? "");
  const [dueDate, setDueDate] = useState(current?.startDate ?? "");
  const [preview, setPreview] = useState<CarryForwardResult | null>(null);
  const [done, setDone] = useState<CarryForwardResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const run = useInvoiceMutation(carryForward);

  const from = years.find(y => y.id === fromId);
  const to = years.find(y => y.id === toId);
  const yearOptions = (filter: (startDate: string) => boolean) =>
    sorted
      .filter(y => filter(y.startDate))
      .map(y => ({
        value: y.id,
        label: y.yearName,
        description: y.archivedAt ? "Archived" : y.isCurrent ? "Current" : undefined
      }));

  const fail = (err: unknown) => setError(isApiError(err) ? err.message : "Something went wrong. Please try again.");

  const check = () => {
    setError(null);
    if (!fromId || !toId) return setError("Pick both years.");
    run.mutate(
      { fromAcademicYearId: fromId, toAcademicYearId: toId, dryRun: true },
      { onSuccess: res => setPreview(res.data), onError: fail }
    );
  };

  const commit = () => {
    setError(null);
    if (!dueDate) return setError("Pick the due date of the previous-dues invoices.");
    run.mutate(
      { fromAcademicYearId: fromId, toAcademicYearId: toId, dueDate, idempotencyKey },
      {
        onSuccess: res => {
          toast.success(res.message);
          setDone(res.data);
        },
        onError: fail
      }
    );
  };

  const footer = done ? (
    <>
      <Button
        onClick={() => {
          onClose();
          navigate(`${OPS_PATHS.invoices}?kind=ARREARS`);
        }}
      >
        Show previous-dues invoices
      </Button>
      <Button variant="primary" onClick={onClose}>
        Done
      </Button>
    </>
  ) : (
    <>
      <Button onClick={onClose} disabled={run.isPending}>
        Cancel
      </Button>
      {preview ? (
        <Button
          variant="primary"
          icon={<ArrowRightLeft />}
          loading={run.isPending}
          disabled={!preview.students}
          onClick={commit}
        >
          Carry {money(preview.total)} forward
        </Button>
      ) : (
        <Button variant="primary" loading={run.isPending} onClick={check}>
          Check what would move
        </Button>
      )}
    </>
  );

  return (
    <Dialog open onClose={onClose} title="Carry dues forward" wide footer={footer} footerStatus={done ? null : error}>
      {done ? (
        <EmptyState
          icon={<CheckCircle2 />}
          title={`${done.students} student${done.students === 1 ? "" : "s"}' dues carried into ${to?.yearName ?? "the new year"}`}
          message={`${plural(done.invoices, "invoice")} of ${from?.yearName ?? "the old year"}, ${money(done.total)} in all, ${done.invoices === 1 ? "is" : "are"} now "Carried forward". Each student owes them on one previous-dues invoice due ${formatDate(dueDate)}.`}
        />
      ) : (
        <div className="stack" style={{ minHeight: 300 }}>
          <div className="form-grid">
            <Select
              label="Unpaid dues of"
              value={fromId}
              onChange={e => {
                setFromId(e.target.value);
                setPreview(null);
              }}
              options={yearOptions(() => true)}
              placeholder="Pick a year"
              required
              hint="Its open invoices (part-paid ones for what is left)"
            />
            <Select
              label="Into"
              value={toId}
              onChange={e => {
                setToId(e.target.value);
                setPreview(null);
              }}
              options={yearOptions(start => !from || start > from.startDate).filter(
                o => !years.find(y => y.id === o.value)?.archivedAt
              )}
              placeholder="Pick a later year"
              required
              hint="Not an archived year"
            />
            <TextInput
              type="date"
              label="Due on"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              required
              hint="Of each previous-dues invoice"
            />
          </div>
          {preview && (
            <>
              <div className="kpis">
                <Kpi label="Students" value={preview.students} />
                <Kpi label="Invoices" value={preview.invoices} />
                <Kpi label="Total" value={money(preview.total)} />
              </div>
              {preview.students ? (
                <DataTable
                  rows={preview.carried}
                  rowKey={c => c.studentId}
                  columns={[
                    {
                      key: "student",
                      header: "Student",
                      render: c => (
                        <div>
                          <div>{c.studentName}</div>
                          <div className="small muted">{c.admissionNumber}</div>
                        </div>
                      )
                    },
                    {
                      key: "invoices",
                      header: "Invoices",
                      render: c => <span className="mono small">{c.invoices.map(i => i.invoiceNumber).join(", ")}</span>
                    },
                    { key: "amount", header: "Dues", align: "right", render: c => money(c.amount) }
                  ]}
                />
              ) : (
                <Alert tone="success" title="Nothing to carry">
                  {from?.yearName} has no unpaid invoices left.
                </Alert>
              )}
              <div className="small muted">
                The old invoices stay in {from?.yearName} as "Carried forward" and take no more payments. Cancelling a
                previous-dues invoice (while nothing is paid on it) reopens them.
              </div>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}
