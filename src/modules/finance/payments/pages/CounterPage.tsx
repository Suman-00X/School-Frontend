/* FI-08 · Collect payment at the counter: pick a student, see what is due, take a payment, print the receipt */
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { Page, PageIntro } from "@/common/ui";
import { studentName, useStudentRecord } from "@/modules/users";
import { isOpen, useStatement } from "../../invoices/api/invoices";
import type { Payment } from "../api/payments";
import { CounterCollectCard } from "../components/CounterCollectCard";
import { CounterCollectedCard } from "../components/CounterCollectedCard";
import { CounterOpenInvoices } from "../components/CounterOpenInvoices";
import { CounterStudentPanel } from "../components/CounterStudentPanel";
import "../../shared/operations.css";

export default function CounterPage() {
  const [search, setSearch] = useSearchParams();
  const studentId = search.get("studentId") ?? "";
  const invoiceId = search.get("invoiceId") ?? "";
  const { selected: year } = useAcademicYear();
  const statement = useStatement(studentId || null, year?.id);
  const student = useStudentRecord(studentId);
  const [done, setDone] = useState<{ payment: Payment; message: string } | null>(null);

  const setParams = (next: { studentId?: string; invoiceId?: string }) =>
    setSearch(
      prev => {
        const p = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(next)) {
          if (v) p.set(k, v);
          else p.delete(k);
        }
        return p;
      },
      { replace: true }
    );

  /* Oldest due first */
  const open = useMemo(
    () =>
      (statement.data?.studentId === studentId ? statement.data.invoices : [])
        .filter(isOpen)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.invoiceNumber.localeCompare(b.invoiceNumber)),
    [statement.data, studentId]
  );
  const picked = open.find(i => i.id === invoiceId) ?? null;

  /* Arriving with only a student: pick the oldest open invoice */
  const pickInvoice = useEffectEvent((id: string) => setParams({ invoiceId: id }));
  const loadedFor = statement.data?.studentId;
  useEffect(() => {
    if (!done && studentId && !invoiceId && open.length && loadedFor === studentId) pickInvoice(open[0].id);
  }, [studentId, invoiceId, open, done, loadedFor]);

  const pickStudent = (id: string) => {
    setDone(null);
    setParams({ studentId: id, invoiceId: "" });
  };

  return (
    <Page>
      <PageIntro>
        Take a payment against a student's invoice and print the receipt. Fees of{" "}
        {year?.yearName ?? "the selected year"}.
      </PageIntro>
      <CounterStudentPanel
        studentId={studentId}
        name={student ? studentName(student) : ""}
        admissionNumber={student?.admissionNumber}
        statement={statement}
        onPick={pickStudent}
      />
      {studentId && (
        <div className="split">
          <CounterOpenInvoices
            loading={statement.isLoading || statement.data?.studentId !== studentId}
            error={statement.error}
            onRetry={() => void statement.refetch()}
            invoices={open}
            picked={picked?.id ?? ""}
            onPick={id => {
              setDone(null);
              setParams({ invoiceId: id });
            }}
          />
          {done ? (
            <CounterCollectedCard
              payment={done.payment}
              message={done.message}
              moreOpen={!!done.payment.balanceAfter || open.some(i => i.id !== done.payment.invoiceId)}
              onAnother={() => {
                setDone(null);
                const next = open.find(i => i.balance > 0);
                setParams({ invoiceId: next?.id ?? "" });
              }}
              onNext={() => {
                setDone(null);
                setParams({ studentId: "", invoiceId: "" });
              }}
            />
          ) : (
            <CounterCollectCard
              key={picked?.id ?? "none"}
              invoice={picked}
              onDone={(payment, message) => setDone({ payment, message })}
            />
          )}
        </div>
      )}
    </Page>
  );
}
