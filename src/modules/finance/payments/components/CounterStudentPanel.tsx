import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { PiggyBank, UserRoundSearch } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useMoney } from "@/common/hooks";
import { Button, Card, EmptyState, Skeleton } from "@/common/ui";
import { StudentSelect } from "@/modules/users";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import { isOpen, type useStatement } from "../../invoices/api/invoices";
import { ApplyCreditDialog } from "../../credits/components/ApplyCreditDialog";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="fact">
      <span className="fact-label">{label}</span>
      <span className="fact-value">{children}</span>
    </div>
  );
}

/* FI-08 · The counter's student picker and the student's account at a glance, with applying credit */
export function CounterStudentPanel({
  studentId,
  name,
  admissionNumber,
  statement,
  onPick
}: {
  studentId: string;
  name: string;
  admissionNumber?: string;
  statement: ReturnType<typeof useStatement>;
  onPick: (id: string) => void;
}) {
  const { can } = useAuth();
  const money = useMoney();
  const [applying, setApplying] = useState(false);
  const s = statement.data?.studentId === studentId ? statement.data : undefined;
  const credit = s?.credit.balance ?? 0;
  const openInvoices = (s?.invoices ?? []).filter(isOpen);

  return (
    <Card>
      <div className="record-head" style={{ alignItems: "flex-end" }}>
        <div style={{ width: "min(360px, 100%)" }}>
          <StudentSelect label="Student" value={studentId} onChange={e => onPick(e.target.value)} error={undefined} />
        </div>
        {studentId && (
          <div className="record-head-facts" style={{ paddingBottom: 18 }}>
            {s ? (
              <>
                <Fact label="Account">
                  <Link to={OPS_PATHS.student(studentId)}>{name || "Open"}</Link>
                </Fact>
                <Fact label="Admission no.">{admissionNumber ?? "—"}</Fact>
                <Fact label="Plan">{s.installmentPlan?.name ?? "Structure default"}</Fact>
                <Fact label="Billed">{money(s.totals.billed)}</Fact>
                <Fact label="Paid">{money(s.totals.paid)}</Fact>
                <Fact label="Balance">{money(s.totals.balance)}</Fact>
                <Fact label="Overdue">
                  <span className={s.totals.overdue > 0 ? "negative" : undefined}>{money(s.totals.overdue)}</span>
                </Fact>
                <Fact label="Credit">{money(credit)}</Fact>
                {credit > 0 && can("finance.credits.apply") && openInvoices.length > 0 && (
                  <Button size="sm" icon={<PiggyBank />} onClick={() => setApplying(true)}>
                    Apply credit
                  </Button>
                )}
              </>
            ) : (
              <Skeleton width={420} height={34} />
            )}
          </div>
        )}
      </div>
      {!studentId && (
        <EmptyState
          icon={<UserRoundSearch />}
          title="Find the student"
          message="Search by name or admission number. Their open invoices appear here."
        />
      )}
      <ApplyCreditDialog
        open={applying}
        onClose={() => setApplying(false)}
        credit={credit}
        invoices={openInvoices.map(i => ({
          id: i.id,
          invoiceNumber: i.invoiceNumber,
          balance: i.balance,
          dueDate: i.dueDate
        }))}
      />
    </Card>
  );
}
