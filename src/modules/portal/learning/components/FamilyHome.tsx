import type { ReactNode } from "react";
import { ArrowRight, BookOpenCheck, CalendarCheck, CreditCard, NotebookPen } from "lucide-react";
import { useAuth } from "@/common/auth";
import { Badge, ButtonLink, Card, SkeletonBlock } from "@/common/ui";
import { formatDate, formatMoney, plural } from "@/common/utils/format";
import { studentFullName, studentLine, studentPath, type PortalStudent } from "../../shared/api/students";
import { ATTENDANCE_LABELS, type AttendanceStatus } from "../api/learning";
import { useFamilyOverview, type FamilySummary } from "../api/overview";
import "../../shared/portal.css";

/* Home for parents and students (UX-010, GTM-020): one card per child with what a family checks
   every day, each line opening its page: attendance today and this month, fees due with Pay,
   homework due, diary days to sign. All of it from one read, GET /me/overview (O2), which the
   warning box above shares; a line shows only when the person may see its page. */
export function FamilyHome() {
  const { can, me, session } = useAuth();
  const overview = useFamilyOverview();
  if (!can("portal.learning.students")) return null;
  const self = (me?.role ?? session?.user.role) === "STUDENT";
  const data = overview.data;
  return (
    <section className="family-home" aria-label={self ? "Your day" : "Your children"}>
      <div className="family-cards">
        {overview.isLoading ? (
          <Card>
            <SkeletonBlock lines={5} />
          </Card>
        ) : overview.error ? (
          <Card>
            <span className="muted">Couldn't load. Please try again in a moment.</span>
          </Card>
        ) : (
          (data?.students ?? []).map((s, i) => (
            <ChildCard key={s.id} student={s as PortalStudent} summary={data?.summaries[i]} self={self} />
          ))
        )}
      </div>
    </section>
  );
}

function ChildCard({ student, summary, self }: { student: PortalStudent; summary?: FamilySummary; self: boolean }) {
  const { can } = useAuth();
  const base = studentPath(student.id);
  const enrolled = !!student.current;
  return (
    <Card
      title={self ? "Your day" : studentFullName(student)}
      subtitle={studentLine(student)}
      footer={
        <ButtonLink variant="link" to={base}>
          {self ? "My school" : `All of ${student.firstName}'s pages`} <ArrowRight size={14} />
        </ButtonLink>
      }
    >
      <ul className="family-lines">
        {summary?.attendance && <AttendanceLine attendance={summary.attendance} to={`${base}/attendance`} />}
        {summary?.fees && <FeesLine fees={summary.fees} to={`${base}/fees`} canPay={can("portal.fees.pay")} />}
        {summary?.homework && <HomeworkLine homework={summary.homework} to={`${base}/homework`} />}
        {summary?.diary && <DiaryLine diary={summary.diary} to={`${base}/diary`} canSign={can("portal.diary.sign")} />}
        {!enrolled && (
          <li className="small muted">
            Not enrolled in a section this year: attendance and homework show once the school enrolls{" "}
            {self ? "you" : student.firstName}.
          </li>
        )}
      </ul>
    </Card>
  );
}

/* One line: icon, what it is, the figure, and an action or link */
function Line({
  icon,
  label,
  to,
  children,
  action
}: {
  icon: ReactNode;
  label: string;
  to: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className="family-line">
      <span className="family-line-icon" aria-hidden>
        {icon}
      </span>
      <span className="family-line-text">
        <ButtonLink variant="link" to={to} className="family-line-label">
          {label}
        </ButtonLink>
        <span className="family-line-value">{children}</span>
      </span>
      {action && <span className="family-line-action">{action}</span>}
    </li>
  );
}

const TODAY_TONES: Record<string, "success" | "danger" | "warning" | "info" | "neutral"> = {
  PRESENT: "success",
  ABSENT: "danger",
  LATE: "warning",
  HALF_DAY: "warning",
  EXCUSED: "info"
};

function AttendanceLine({ attendance: a, to }: { attendance: NonNullable<FamilySummary["attendance"]>; to: string }) {
  return (
    <Line icon={<CalendarCheck />} label="Attendance" to={to}>
      Today:{" "}
      {a.today ? (
        <Badge tone={TODAY_TONES[a.today] ?? "neutral"}>
          {ATTENDANCE_LABELS[a.today as AttendanceStatus] ?? a.today}
        </Badge>
      ) : (
        <span className="muted">not marked yet</span>
      )}
      <span className="family-line-sub">
        This month: {a.month.present} present{a.month.absent ? `, ${a.month.absent} absent` : ""}
        {a.percentage !== null ? ` · ${a.percentage}% this year` : ""}
      </span>
    </Line>
  );
}

function FeesLine({ fees: f, to, canPay }: { fees: NonNullable<FamilySummary["fees"]>; to: string; canPay: boolean }) {
  const money = (n: number) => formatMoney(n, f.currency);
  /* No Pay when the school takes no online payments: the line still opens the fee page */
  return (
    <Line
      icon={<CreditCard />}
      label="Fees"
      to={to}
      action={
        canPay && f.payable && f.onlinePayments ? (
          <ButtonLink size="sm" variant="primary" to={to}>
            Pay {money(f.balance)}
          </ButtonLink>
        ) : undefined
      }
    >
      {f.balance > 0 ? (
        <>
          {money(f.balance)} due
          {f.overdue > 0 && <span className="family-line-sub po-danger">{money(f.overdue)} overdue</span>}
        </>
      ) : (
        <span className="muted">{f.invoices ? "Nothing due" : "No fees billed yet"}</span>
      )}
    </Line>
  );
}

function HomeworkLine({ homework: hw, to }: { homework: NonNullable<FamilySummary["homework"]>; to: string }) {
  return (
    <Line icon={<BookOpenCheck />} label="Homework" to={to}>
      {hw.pending === 0 ? (
        <span className="muted">Nothing pending</span>
      ) : (
        <>
          {hw.pending} to do
          {hw.next && (
            <span className="family-line-sub" title={hw.next.title}>
              Next: {hw.next.title} · {formatDate(hw.next.dueDate)}
            </span>
          )}
        </>
      )}
    </Line>
  );
}

/* Diary days of the last week with entries that a parent hasn't signed (or that changed since) */
function DiaryLine({
  diary: d,
  to,
  canSign
}: {
  diary: NonNullable<FamilySummary["diary"]>;
  to: string;
  canSign: boolean;
}) {
  return (
    <Line icon={<NotebookPen />} label="Diary" to={to}>
      {canSign && d.toSign ? (
        <span className="po-warning">{plural(d.toSign, "day")} to sign</span>
      ) : d.latest ? (
        <span>
          Latest: {formatDate(d.latest)}
          {canSign && <span className="muted"> · signed</span>}
        </span>
      ) : (
        <span className="muted">No entries this week</span>
      )}
    </Line>
  );
}
