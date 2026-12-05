import { Fragment, useMemo } from "react";
import { TextInput } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import type { Slot, TimetableGroup } from "../utils/timetableGroups";
import "./calendar.css";

/* AC-05 exam timetable: one row per subject of each class, all its sections sat together.
   A date picked on a row without times takes the times of the row above. */
export function ExamTimetableEditor({
  groups,
  slots,
  onChange,
  errors,
  min,
  max
}: {
  groups: TimetableGroup[];
  slots: Record<string, Slot>;
  onChange: (next: Record<string, Slot>) => void;
  errors: Record<string, string>;
  min?: string;
  max?: string;
}) {
  const classes = useMemo(() => {
    const out: { classId: string; className: string; groups: TimetableGroup[] }[] = [];
    for (const g of groups) {
      const last = out.at(-1);
      if (last?.classId === g.classId) last.groups.push(g);
      else out.push({ classId: g.classId, className: g.className, groups: [g] });
    }
    return out;
  }, [groups]);

  const set = (g: TimetableGroup, change: Partial<Slot>) => {
    const current = slots[g.key] ?? { examDate: "", startTime: "", endTime: "" };
    const next = { ...current, ...change };
    if (change.examDate && !current.startTime && !current.endTime) {
      const i = groups.indexOf(g);
      const above = groups
        .slice(0, i)
        .reverse()
        .map(x => slots[x.key])
        .find(s => s?.startTime && s.endTime);
      if (above) Object.assign(next, { startTime: above.startTime, endTime: above.endTime });
    }
    onChange({ ...slots, [g.key]: next });
  };

  return (
    <div className="exam-tt">
      <div className="exam-tt-row exam-tt-head" aria-hidden>
        <span>Subject</span>
        <span>Day</span>
        <span>Starts</span>
        <span>Ends</span>
      </div>
      {classes.map(c => (
        <Fragment key={c.classId}>
          <div className="exam-tt-class">{c.className}</div>
          {c.groups.map(g => {
            const s = slots[g.key] ?? { examDate: "", startTime: "", endTime: "" };
            return (
              <div key={g.key} className="exam-tt-row">
                <span className="exam-tt-subject">
                  <strong>{g.title}</strong>
                  <span className="small muted">
                    {g.sectionNames.length === 1
                      ? `Section ${g.sectionNames[0]}`
                      : `Sections ${g.sectionNames.join(", ")}`}
                    {g.differs && " · now at different times, saving sets one"}
                  </span>
                </span>
                <TextInput
                  label="Day"
                  aria-label={`${c.className} ${g.title} day`}
                  type="date"
                  min={min}
                  max={max}
                  value={s.examDate}
                  error={errors[`${g.key}.examDate`]}
                  onChange={e => set(g, { examDate: e.target.value })}
                />
                <TextInput
                  label="Starts"
                  aria-label={`${c.className} ${g.title} start time`}
                  type="time"
                  value={s.startTime}
                  error={errors[`${g.key}.startTime`]}
                  onChange={e => set(g, { startTime: e.target.value })}
                />
                <TextInput
                  label="Ends"
                  aria-label={`${c.className} ${g.title} end time`}
                  type="time"
                  value={s.endTime}
                  error={errors[`${g.key}.endTime`]}
                  onChange={e => set(g, { endTime: e.target.value })}
                />
              </div>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}

/* Read-only: the timetable as it is */
export function ExamTimetableView({ groups }: { groups: TimetableGroup[] }) {
  return (
    <div className="exam-tt">
      {groups.map((g, i) => (
        <Fragment key={g.key}>
          {groups[i - 1]?.classId !== g.classId && <div className="exam-tt-class">{g.className}</div>}
          <div className="exam-tt-row exam-tt-read">
            <span className="exam-tt-subject">
              <strong>{g.title}</strong>
              <span className="small muted">Sections {g.sectionNames.join(", ")}</span>
            </span>
            <span>{g.initial.examDate ? formatDate(g.initial.examDate) : <span className="muted">No day</span>}</span>
            <span className="nowrap">
              {g.initial.startTime ? `${g.initial.startTime}–${g.initial.endTime}` : <span className="muted">—</span>}
            </span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
