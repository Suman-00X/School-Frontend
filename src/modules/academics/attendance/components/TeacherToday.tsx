import { useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiList } from "@/common/hooks";
import { Badge, ButtonLink, Card, SkeletonBlock } from "@/common/ui";
import { formatDate, todayIso } from "@/common/utils/format";
import { MY_TIMETABLE_PATH, type TeacherTimetable } from "../../timetable/api/timetable";
import { HOMEWORK_PATH, homeworkPath, type Homework } from "../../homework/api/homework";
import { STUDENT_LEAVES_PATH } from "../../student-leaves/api/studentLeaves";
import { registerKey, type MissingRegisters } from "../api/attendance";
import { ATTENDANCE_PAGES, registerLink } from "../api/paths";
import "./attendance.css";

/* "08:45:00" → "8:45 AM" */
const clock = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return new Date(2026, 0, 1, h, m || 0).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};
const minutesOf = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + (m || 0);
};

/* Home for teachers (UX-010): today's classes, the registers still to take, homework handed in
   and not yet reviewed, and leave requests waiting for them, each opening the page to act on.
   Every card is the same height whether it is loading, empty or full. */
export function TeacherToday() {
  const { can } = useAuth();
  if (!can("portal.learning.teaching")) return null;
  return (
    <section className="teacher-today" aria-label="Your day">
      <TodaysClasses />
      {can("academics.attendance.readMissingRegisters") && <RegistersToTake />}
      {can("academics.homework.read") && <HomeworkToReview />}
      {can("academics.studentLeaves.read") && <LeaveToDecide />}
    </section>
  );
}

function TodayCard({ title, to, linkLabel, loading, children }: { title: string; to: string; linkLabel: string; loading: boolean; children?: ReactNode }) {
  return (
    <Card
      title={title}
      footer={
        <ButtonLink variant="link" to={to}>
          {linkLabel} <ArrowRight size={14} />
        </ButtonLink>
      }
    >
      {loading ? <SkeletonBlock lines={4} /> : children}
    </Card>
  );
}

function TodaysClasses() {
  const tt = useApiGet<TeacherTimetable>(MY_TIMETABLE_PATH);
  /* When the page opened (the "Now" mark is a hint; the timetable page keeps it live) */
  const [now] = useState(() => new Date());
  const minutes = now.getHours() * 60 + now.getMinutes();
  const today = tt.data?.days.find(d => d.weekday % 7 === now.getDay());
  const slots = [...(today?.slots ?? [])].sort((a, b) => a.period.periodNumber - b.period.periodNumber);
  /* No teacher profile (404) or no timetable yet: say so rather than an error */
  const missing = isApiError(tt.error) && tt.error.status === 404;
  return (
    <TodayCard title="Today's classes" to="/me/teaching/timetable" linkLabel="My timetable" loading={tt.isLoading}>
      {tt.error && !missing ? (
        <p className="muted">Couldn't load your timetable.</p>
      ) : !slots.length ? (
        <p className="muted">No classes on your timetable today.</p>
      ) : (
        <ul className="today-list">
          {slots.slice(0, 7).map(s => {
            const live = minutes >= minutesOf(s.period.startTime) && minutes < minutesOf(s.period.endTime);
            return (
              <li key={s.id} className={live ? "now" : undefined}>
                <span className="small muted nowrap today-time">{clock(s.period.startTime)}</span>
                <span className="today-grow today-two" title={[s.section?.name, s.subject?.subjectName].filter(Boolean).join(" · ")}>
                  <span>{s.section?.name ?? "Class"}</span>
                  <span className="small muted">{[s.subject?.subjectName ?? "Lesson", s.room].filter(Boolean).join(" · ")}</span>
                </span>
                {live && <Badge tone="primary">Now</Badge>}
                {s.section && (
                  <ButtonLink size="sm" to={registerLink(s.section.id, todayIso())} aria-label={`Attendance for ${s.section.name}`}>
                    Attendance
                  </ButtonLink>
                )}
              </li>
            );
          })}
          {slots.length > 7 && <li className="small muted">and {slots.length - 7} more</li>}
        </ul>
      )}
    </TodayCard>
  );
}

function RegistersToTake() {
  const today = todayIso();
  const q = useApiGet<MissingRegisters>("/academics/attendance/missing-registers", { from: today, to: today });
  const rows = q.data?.registers ?? [];
  return (
    <TodayCard title="Registers to take" to={`${ATTENDANCE_PAGES.missing}?from=${today}&to=${today}`} linkLabel="Missing registers" loading={q.isLoading}>
      {q.error ? (
        <p className="muted">Couldn't load the registers.</p>
      ) : !rows.length ? (
        <p className="muted">Nothing waiting: every register due so far today is taken.</p>
      ) : (
        <ul className="today-list">
          {rows.slice(0, 5).map(r => (
            <li key={`${r.section.id}|${r.kind}|${r.periodNumber}`}>
              <span className="today-grow">
                {r.section.name} <span className="muted">· {r.label}</span>
              </span>
              <ButtonLink size="sm" variant="primary" to={registerLink(r.section.id, r.date, registerKey(r.kind, r.periodNumber))}>
                Take
              </ButtonLink>
            </li>
          ))}
          {rows.length > 5 && <li className="small muted">and {rows.length - 5} more</li>}
        </ul>
      )}
    </TodayCard>
  );
}

/* Of the 20 most recent pieces of homework (yours, as the list is scoped), those with work
   handed in and not yet graded */
function HomeworkToReview() {
  const list = useApiList<Homework>(HOMEWORK_PATH, { limit: 20 });
  const waiting = (list.rows ?? []).filter(h => (h.submissions?.submitted ?? 0) > (h.submissions?.graded ?? 0));
  return (
    <TodayCard title="Homework to review" to={HOMEWORK_PATH} linkLabel="All homework" loading={list.isLoading}>
      {list.error ? (
        <p className="muted">Couldn't load homework.</p>
      ) : !waiting.length ? (
        <p className="muted">Nothing handed in is waiting for you.</p>
      ) : (
        <ul className="today-list">
          {waiting.slice(0, 5).map(h => (
            <li key={h.id}>
              <span className="today-grow today-two">
                <ButtonLink variant="link" to={homeworkPath(h.id)} className="today-title" title={h.title}>
                  {h.title}
                </ButtonLink>
                <span className="small muted">
                  {(h.submissions?.submitted ?? 0) - (h.submissions?.graded ?? 0)} to grade · {h.subject?.subjectName ?? "Homework"} · due {formatDate(h.dueDate)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </TodayCard>
  );
}

function LeaveToDecide() {
  const list = useApiList<{ id: string }>(STUDENT_LEAVES_PATH, { status: "PENDING", limit: 1 });
  const total = list.meta?.total ?? 0;
  return (
    <TodayCard title="Leave requests" to={ATTENDANCE_PAGES.leave} linkLabel="Leave requests" loading={list.isLoading}>
      {list.error ? (
        <p className="muted">Couldn't load leave requests.</p>
      ) : total ? (
        <p>
          <strong>{total}</strong> {total === 1 ? "request is" : "requests are"} waiting for your decision.
        </p>
      ) : (
        <p className="muted">No leave request is waiting.</p>
      )}
    </TodayCard>
  );
}
