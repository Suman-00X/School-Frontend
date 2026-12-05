import type { ReactNode } from "react";
import { ArrowRight, BookOpenCheck, CalendarCheck, CreditCard, NotebookPen } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiList } from "@/common/hooks";
import { Badge, ButtonLink, Card, Skeleton, SkeletonBlock } from "@/common/ui";
import { formatDate, formatMoney, todayIso } from "@/common/utils/format";
import { useSchoolCurrency } from "@/modules/users/shared";
import { studentFullName, studentLine, studentPath, useMyStudents, type PortalStudent } from "../../shared/api/students";
import { feesPath, isPayable, type Statement } from "../../fees/api/fees";
import { homeworkListPath, type Homework } from "../../homework/api/homework";
import { diaryPath, type FamilyDiarySummary } from "../../diary/api/diary";
import { ATTENDANCE_LABELS, attendancePath, type StudentAttendance } from "../api/learning";
import "../../shared/portal.css";

/* Home for parents and students (UX-010, GTM-020): one card per child with what a family checks
   every day, each line opening its page: attendance today and this month, fees due with Pay,
   homework due, diary days to sign. The same reads as the child's own pages (cached together). */
export function FamilyHome() {
  const { can, me, session } = useAuth();
  const students = useMyStudents();
  if (!can("portal.learning.students")) return null;
  const self = (me?.role ?? session?.user.role) === "STUDENT";
  const list = students.data ?? [];
  return (
    <section className="family-home" aria-label={self ? "Your day" : "Your children"}>
      {students.isLoading ? (
        <div className="family-cards">
          <Card>
            <SkeletonBlock lines={5} />
          </Card>
        </div>
      ) : (
        <div className="family-cards">
          {list.map(s => (
            <ChildCard key={s.id} student={s} self={self} />
          ))}
        </div>
      )}
    </section>
  );
}

function ChildCard({ student, self }: { student: PortalStudent; self: boolean }) {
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
        {enrolled && <AttendanceLine studentId={student.id} to={`${base}/attendance`} />}
        {can("portal.fees.read") && <FeesLine studentId={student.id} to={`${base}/fees`} canPay={can("portal.fees.pay")} />}
        {enrolled && can("portal.homework.read") && <HomeworkLine studentId={student.id} to={`${base}/homework`} />}
        {enrolled && can("portal.diary.read") && <DiaryLine studentId={student.id} to={`${base}/diary`} canSign={can("portal.diary.sign")} />}
        {!enrolled && <li className="small muted">Not enrolled in a section this year: attendance and homework show once the school enrolls {self ? "you" : student.firstName}.</li>}
      </ul>
    </Card>
  );
}

/* One line: icon, what it is, the figure, and an action or link. Keeps its height while loading. */
function Line({ icon, label, to, loading, children, action }: { icon: ReactNode; label: string; to: string; loading: boolean; children?: ReactNode; action?: ReactNode }) {
  return (
    <li className="family-line">
      <span className="family-line-icon" aria-hidden>
        {icon}
      </span>
      <span className="family-line-text">
        <ButtonLink variant="link" to={to} className="family-line-label">
          {label}
        </ButtonLink>
        <span className="family-line-value">{loading ? <Skeleton width={140} /> : children}</span>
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

function AttendanceLine({ studentId, to }: { studentId: string; to: string }) {
  const att = useApiGet<StudentAttendance>(attendancePath(studentId));
  const today = todayIso();
  const month = today.slice(0, 7);
  const a = att.data;
  const todayMark = a?.days.find(d => d.date === today);
  const monthDays = (a?.days ?? []).filter(d => d.date.startsWith(month));
  const absent = monthDays.filter(d => d.status === "ABSENT").length;
  const present = monthDays.filter(d => d.status === "PRESENT" || d.status === "LATE" || d.status === "HALF_DAY").length;
  return (
    <Line icon={<CalendarCheck />} label="Attendance" to={to} loading={att.isLoading}>
      {att.error ? (
        <span className="muted">Couldn't load</span>
      ) : (
        <>
          Today:{" "}
          {todayMark ? (
            <Badge tone={TODAY_TONES[todayMark.status] ?? "neutral"}>{ATTENDANCE_LABELS[todayMark.status] ?? todayMark.status}</Badge>
          ) : (
            <span className="muted">not marked yet</span>
          )}
          <span className="family-line-sub">
            This month: {present} present{absent ? `, ${absent} absent` : ""}
            {a?.percentage !== null && a?.percentage !== undefined ? ` · ${a.percentage}% this year` : ""}
          </span>
        </>
      )}
    </Line>
  );
}

function FeesLine({ studentId, to, canPay }: { studentId: string; to: string; canPay: boolean }) {
  const schoolCurrency = useSchoolCurrency();
  const st = useApiGet<Statement>(feesPath(studentId));
  const s = st.data;
  const money = (n: number) => formatMoney(n, s?.currency ?? schoolCurrency);
  /* No Pay when the school takes no online payments: the line still opens the fee page */
  const payable = !!s?.invoices.some(isPayable) && s?.onlinePayments !== false;
  return (
    <Line
      icon={<CreditCard />}
      label="Fees"
      to={to}
      loading={st.isLoading}
      action={
        canPay && payable && s ? (
          <ButtonLink size="sm" variant="primary" to={to}>
            Pay {money(s.totals.balance)}
          </ButtonLink>
        ) : undefined
      }
    >
      {st.error ? (
        <span className="muted">Couldn't load</span>
      ) : s && s.totals.balance > 0 ? (
        <>
          {money(s.totals.balance)} due
          {s.totals.overdue > 0 && <span className="family-line-sub po-danger">{money(s.totals.overdue)} overdue</span>}
        </>
      ) : (
        <span className="muted">{s?.invoices.length ? "Nothing due" : "No fees billed yet"}</span>
      )}
    </Line>
  );
}

function HomeworkLine({ studentId, to }: { studentId: string; to: string }) {
  const list = useApiList<Homework>(homeworkListPath(studentId), { status: "pending", limit: 1 });
  const total = list.meta?.total ?? 0;
  const next = list.rows?.[0];
  return (
    <Line icon={<BookOpenCheck />} label="Homework" to={to} loading={list.isLoading}>
      {list.error ? (
        <span className="muted">Couldn't load</span>
      ) : total === 0 ? (
        <span className="muted">Nothing pending</span>
      ) : (
        <>
          {total} to do
          {next && (
            <span className="family-line-sub" title={next.title}>
              Next: {next.title} · {formatDate(next.dueDate)}
            </span>
          )}
        </>
      )}
    </Line>
  );
}

/* YYYY-MM-DD `n` days before `iso` (local calendar) */
const daysBefore = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/* Diary days of the last week with entries that a parent hasn't signed (or that changed since) */
function DiaryLine({ studentId, to, canSign }: { studentId: string; to: string; canSign: boolean }) {
  const today = todayIso();
  const days = useApiGet<FamilyDiarySummary[]>(`${diaryPath(studentId)}/days`, { from: daysBefore(today, 6), to: today });
  const open = (days.data ?? []).filter(d => d.entries > 0 && (!d.signedAt || d.changedSinceSigned));
  const latest = (days.data ?? []).filter(d => d.entries > 0).sort((a, b) => b.date.localeCompare(a.date))[0];
  return (
    <Line icon={<NotebookPen />} label="Diary" to={to} loading={days.isLoading}>
      {days.error ? (
        <span className="muted">Couldn't load</span>
      ) : canSign && open.length ? (
        <span className="po-warning">
          {open.length} day{open.length === 1 ? "" : "s"} to sign
        </span>
      ) : latest ? (
        <span>
          Latest: {formatDate(latest.date)}
          {canSign && <span className="muted"> · signed</span>}
        </span>
      ) : (
        <span className="muted">No entries this week</span>
      )}
    </Line>
  );
}
