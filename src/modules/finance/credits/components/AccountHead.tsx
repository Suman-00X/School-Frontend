import { HandCoins, SquarePlus, UserRound } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useMoney } from "@/common/hooks";
import { Badge, Button, ButtonLink, Card, Kpi, Select, Skeleton } from "@/common/ui";
import type { StudentBrief } from "../../shared/api/records";
import { OPS_PATHS } from "../../shared/utils/opsPaths";
import type { Statement } from "../../invoices/api/invoices";

/* Student account: the student's facts, the year picker, actions and the year's figures */
export function AccountHead({
  studentId,
  who,
  statement: s,
  yearId,
  onYearChange,
  onCharge
}: {
  studentId: string;
  who: StudentBrief | undefined;
  statement: Statement | undefined;
  yearId: string;
  onYearChange: (yearId: string) => void;
  onCharge: () => void;
}) {
  const { can } = useAuth();
  const money = useMoney();
  const { years, readOnly } = useAcademicYear();
  return (
    <>
      <Card>
        <div className="record-head">
          <div className="record-head-facts">
            <span className="row" style={{ gap: 8 }}>
              <Badge tone="primary">{who ? <span className="mono">{who.admissionNumber}</span> : "…"}</Badge>
              {s && <span className="small muted">Plan: {s.installmentPlan?.name ?? "the structure's default"}</span>}
            </span>
            {years.length > 0 && (
              <Select
                className="select-sm"
                aria-label="Academic year"
                style={{ width: "auto", minWidth: 140 }}
                value={yearId || s?.academicYearId || ""}
                options={years.map(y => ({ value: y.id, label: y.yearName + (y.isCurrent ? " (current)" : "") }))}
                onChange={e => onYearChange(e.target.value)}
              />
            )}
          </div>
          <div className="row">
            {can("users.students.read") && (
              <ButtonLink to={`/users/students/${studentId}`} icon={<UserRound />}>
                Profile
              </ButtonLink>
            )}
            {can("finance.invoices.issue") && !readOnly && (
              <Button icon={<SquarePlus />} onClick={onCharge}>
                Charge
              </Button>
            )}
            {can("finance.payments.collect") && (
              <ButtonLink variant="primary" icon={<HandCoins />} to={OPS_PATHS.collect(studentId)}>
                Collect payment
              </ButtonLink>
            )}
          </div>
        </div>
      </Card>
      <div className="kpis">
        <Kpi label="Billed" value={s ? money(s.totals.billed) : <Skeleton width={90} height={22} />} />
        <Kpi label="Paid" value={s ? money(s.totals.paid) : <Skeleton width={90} height={22} />} />
        <Kpi
          label="Balance"
          value={s ? money(s.totals.balance) : <Skeleton width={90} height={22} />}
          hint={s?.totals.carriedForward ? `${money(s.totals.carriedForward)} carried to a later year` : undefined}
        />
        <Kpi
          label="Overdue"
          value={
            s ? (
              <span className={s.totals.overdue > 0 ? "negative" : undefined}>{money(s.totals.overdue)}</span>
            ) : (
              <Skeleton width={90} height={22} />
            )
          }
        />
        <Kpi label="Refunded" value={s ? money(s.totals.refunded) : <Skeleton width={90} height={22} />} />
        <Kpi label="Credit" value={s ? money(s.credit.balance) : <Skeleton width={90} height={22} />} />
      </div>
    </>
  );
}
