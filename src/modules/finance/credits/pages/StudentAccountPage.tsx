/* FI-11 · Student account: a year's statement (summary, invoices, payments, refunds) and the student's credit */
import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useApiGet } from "@/common/hooks";
import { DrillHeader } from "@/common/layout/ShellHeader";
import { Card, ErrorState, Page, Skeleton, useTabParam, type TabItem } from "@/common/ui";
import type { StudentBrief } from "../../shared/api/records";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import { useStatement } from "../../invoices/api/invoices";
import { ChargeStudentsDialog } from "../../invoices/components/ChargeStudentsDialog";
import { AccountCreditTab } from "../components/AccountCreditTab";
import { AccountHead } from "../components/AccountHead";
import { InvoicesTab, PastPaymentsTab, PaymentsTab, RefundsTab } from "../components/AccountStatementTabs";
import { AccountSummaryTab } from "../components/AccountSummaryTab";
import "../../shared/operations.css";
import { segment } from "@/common/api";

type StudentRecord = StudentBrief & { userId: string };

export default function StudentAccountPage() {
  const { studentId = "" } = useParams();
  const { can } = useAuth();
  const { years, selected } = useAcademicYear();
  const [yearId, setYearId] = useState(selected?.id ?? "");
  const [charging, setCharging] = useState(false);
  const statement = useStatement(studentId, yearId || selected?.id);
  const student = useApiGet<StudentRecord>(can("users.students.read") ? `/users/students/${segment(studentId)}` : null);
  const s = statement.data?.studentId === studentId ? statement.data : undefined;
  const embedded = s?.invoices[0]?.student;
  const who = student.data ?? embedded;
  const name = who ? `${who.user.firstName} ${who.user.lastName}`.trim() : "";
  const year = years.find(y => y.id === (s?.academicYearId ?? yearId)) ?? selected;

  const tabs: TabItem[] = [
    { id: "summary", label: "Summary" },
    { id: "invoices", label: "Invoices" },
    { id: "payments", label: "Payments" },
    { id: "refunds", label: "Refunds" },
    /* Brought in from the school's old system (AUD-031) */
    { id: "past", label: "Before the move", hidden: !statement.data?.pastPayments?.length },
    { id: "credit", label: "Credit", hidden: !can("finance.credits.read") }
  ];
  const [tab, setTab] = useTabParam(tabs);

  const header = (
    <DrillHeader
      back={OPS_PATHS.invoices}
      backLabel="Back to invoices"
      title={
        <span
          style={{
            display: "inline-block",
            width: "min(240px, 40vw)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            verticalAlign: "bottom"
          }}
          title={name}
        >
          {name || <Skeleton width={140} height={16} />}
        </span>
      }
      tabs={tabs}
      value={tab}
      onChange={setTab}
    />
  );

  if (statement.error && !s)
    return (
      <Page>
        {header}
        <ErrorState error={statement.error} onRetry={() => void statement.refetch()} />
      </Page>
    );

  return (
    <Page>
      {header}
      <AccountHead
        studentId={studentId}
        who={who}
        statement={s}
        yearId={yearId}
        onYearChange={setYearId}
        onCharge={() => setCharging(true)}
      />
      {!s ? (
        <Card>
          <Skeleton height={160} />
        </Card>
      ) : (
        <>
          {tab === "summary" && (
            <AccountSummaryTab
              statement={s}
              studentId={studentId}
              name={name}
              yearId={s.academicYearId}
              yearName={year?.yearName ?? "this year"}
            />
          )}
          {tab === "invoices" && <InvoicesTab statement={s} yearName={year?.yearName ?? "this year"} />}
          {tab === "payments" && <PaymentsTab statement={s} />}
          {tab === "refunds" && <RefundsTab statement={s} />}
          {tab === "past" && <PastPaymentsTab statement={s} />}
          {tab === "credit" && <AccountCreditTab studentId={studentId} name={name} statement={s} />}
        </>
      )}
      {charging && <ChargeStudentsDialog studentId={studentId} onClose={() => setCharging(false)} />}
    </Page>
  );
}
