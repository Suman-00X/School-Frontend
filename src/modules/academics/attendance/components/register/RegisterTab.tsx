import { CalendarOff, ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import { Button, Card, EmptyState, ErrorState, Select, SkeletonBlock, TextInput } from "@/common/ui";
import { onTablistKeyDown, tabIndexOf } from "@/common/ui/focus";
import { addDays } from "@/common/utils/dates";
import { formatDate, todayIso } from "@/common/utils/format";
import { useMyTeaching } from "../../../shared/api/teaching";
import { useSectionSubjects } from "../../../timetable/api/timetable";
import {
  CLOSURE_TEXT,
  MODE_TEXT,
  parseRegisterKey,
  REGISTER_PATH,
  useWorkingDays,
  weekdayName,
  type RegisterDay
} from "../../api/attendance";
import { useSectionParam } from "../../hooks/useSectionParam";
import { RegisterEditor } from "../RegisterEditor";
import { RegisterChip } from "./RegisterChip";
import { WholeDay } from "./WholeDay";
import { sectionTitle } from "../../../shared/utils/sectionTitle";

const WHOLE_DAY = "day";

/* One section's day: its register chips, then one register to take or retake, or the whole day */
export function RegisterTab() {
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const teaching = useMyTeaching();
  const { sectionId, sections, search, set } = useSectionParam();
  const today = todayIso();
  const raw = search.get("date");
  const date = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today;
  const chosen = search.get("register");
  const subjects = useSectionSubjects(sectionId);

  const calendar = useWorkingDays(addDays(date, -45), addDays(date, 45));
  const closed = calendar.data?.closedDays.find(c => c.date === date);
  const working = calendar.data?.workingDays ?? [];
  const prevDay = [...working].reverse().find(d => d < date);
  const nextDay = working.find(d => d > date && d <= today);

  const day = useApiGet<RegisterDay>(sectionId && !closed ? REGISTER_PATH : null, { sectionId, date });
  const d = day.data;
  const multi = d && d.mode !== "DAILY";
  const key = chosen ?? (d && !multi ? "DAY" : WHOLE_DAY);
  const register = d?.registers.find(r => r.key === key);
  const parsed = key !== WHOLE_DAY ? parseRegisterKey(key) : null;

  /* Daily and half-day registers: class teacher or deputy; period registers: any teacher of the section */
  const mayRecord = (kind: string) =>
    can("academics.attendance.record") &&
    !readOnly &&
    (kind === "PERIOD" ? teaching.teaches(sectionId) : teaching.leads(sectionId));

  const sectionOptions = sections.options;
  const label = sections.byId.get(sectionId);

  const bar = (
    <div className="reg-bar">
      <Select
        label="Section"
        className="select-sm"
        value={sectionId}
        required
        onChange={e => set({ sectionId: e.target.value, register: null })}
        options={sectionOptions}
        placeholder={sections.isLoading ? "Loading sections…" : "Pick a section"}
      />
      <div className="reg-date">
        <Button
          size="sm"
          icon={<ChevronLeft />}
          aria-label="Previous school day"
          title="Previous school day"
          disabled={!prevDay}
          onClick={() => set({ date: prevDay!, register: null })}
        />
        <TextInput
          label="Date"
          type="date"
          className="input-sm"
          value={date}
          max={today}
          error={undefined}
          onChange={e =>
            e.target.value && set({ date: e.target.value === today ? null : e.target.value, register: null })
          }
        />
        <Button
          size="sm"
          icon={<ChevronRight />}
          aria-label="Next school day"
          title="Next school day"
          disabled={!nextDay}
          onClick={() => set({ date: nextDay === today ? null : nextDay!, register: null })}
        />
      </div>
      <span className="small muted" style={{ alignSelf: "center", marginLeft: "auto" }}>
        {weekdayName(date)}
        {d ? ` · ${MODE_TEXT[d.mode]}` : ""}
      </span>
    </div>
  );

  /* Arrow keys move between the chips (AUD-161); Tab enters at the open one, else the first */
  const tabKeys = [...(d && multi ? [WHOLE_DAY] : []), ...(d?.registers.map(r => r.key) ?? [])];
  const tabStop = tabKeys.includes(key) ? key : tabKeys[0];
  const chips = (
    <div className="reg-chips" role="tablist" aria-label="Registers" onKeyDown={onTablistKeyDown}>
      {d && multi && (
        <button
          type="button"
          role="tab"
          aria-selected={key === WHOLE_DAY}
          tabIndex={tabIndexOf(tabStop === WHOLE_DAY)}
          className={`reg-chip${key === WHOLE_DAY ? " is-active" : ""}`}
          onClick={() => set({ register: null })}
        >
          <span className="reg-chip-label">Whole day</span>
          <span className="reg-chip-state">
            {d.registers.filter(r => r.taken).length} of {d.registers.filter(r => !r.free).length} taken
          </span>
        </button>
      )}
      {d?.registers.map(r => (
        <RegisterChip
          key={r.key}
          register={r}
          active={key === r.key}
          tabStop={tabStop === r.key}
          onClick={() => set({ register: r.key })}
        />
      ))}
      {d && multi && d.registers.length === 0 && (
        <span className="small muted">Nothing is timetabled for this section on {weekdayName(date)}s.</span>
      )}
    </div>
  );

  let body;
  if (!sectionId)
    body = (
      <EmptyState icon={<ClipboardList />} title="Pick a section" message="Its registers for the day appear here." />
    );
  else if (date > today)
    body = (
      <EmptyState
        icon={<CalendarOff />}
        title="That day hasn't come yet"
        message="Attendance can be taken for today or an earlier day."
      />
    );
  else if (closed)
    body = (
      <EmptyState
        icon={<CalendarOff />}
        title={`${weekdayName(date)} ${formatDate(date)} is ${CLOSURE_TEXT[closed.reason] ?? "a closed day"}`}
        message={closed.title ? `${closed.title}: no registers are taken.` : "No registers are taken on closed days."}
        actions={
          prevDay && <Button onClick={() => set({ date: prevDay, register: null })}>Go to {formatDate(prevDay)}</Button>
        }
      />
    );
  else if (day.error) body = <ErrorState error={day.error} onRetry={() => void day.refetch()} />;
  else if (!d)
    body = (
      <div style={{ padding: 18 }}>
        <SkeletonBlock lines={6} />
      </div>
    );
  else if (key === WHOLE_DAY) body = <WholeDay day={d} />;
  else if (parsed)
    body = (
      <RegisterEditor
        key={`${sectionId}|${date}|${key}`}
        sectionId={sectionId}
        date={date}
        kind={parsed.kind}
        periodNumber={parsed.periodNumber}
        title={`${register?.label ?? key} · ${label ? sectionTitle(label) : ""} · ${formatDate(date)}`}
        canRecord={mayRecord(parsed.kind)}
        subjects={(subjects.data ?? []).map(s => ({ id: s.subjectId, subjectName: s.subject.subjectName }))}
        defaultSubjectId={register?.subject?.id ?? null}
        onSaved={() => void day.refetch()}
      />
    );

  return (
    <div className="stack">
      <Card flush>
        {bar}
        {chips}
      </Card>
      {key === WHOLE_DAY || !parsed || !d || closed || !sectionId ? <Card flush>{body}</Card> : body}
    </div>
  );
}
