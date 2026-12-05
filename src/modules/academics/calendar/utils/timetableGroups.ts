import { hhmm } from "@/common/utils/format";
import { componentLabel, type ExamPaper } from "../../exams/api/exams";
import type { Section } from "../../classes/api/sections";
import type { TimetableRow } from "../api/calendar";

/* An exam's papers grouped for the timetable editor: one row per subject of each class */

/* When one subject is sat */
export type Slot = { examDate: string; startTime: string; endTime: string };

/* A subject (or one component of it) a class sits: one date and time for all its sections' papers */
export type TimetableGroup = {
  key: string;
  classId: string;
  className: string;
  classOrder: number;
  title: string;
  sectionNames: string[];
  papers: ExamPaper[];
  /* The papers' current schedule (the first paper's when its sections differ) */
  initial: Slot;
  /* The sections are sat at different times now: saving gives them one */
  differs: boolean;
};

const slotOf = (p: ExamPaper): Slot => ({
  examDate: p.examDate ?? "",
  startTime: hhmm(p.startTime),
  endTime: hhmm(p.endTime)
});
const sameSlot = (a: Slot, b: Slot) =>
  a.examDate === b.examDate && a.startTime === b.startTime && a.endTime === b.endTime;

/* The exam's papers by class, then subject */
export function groupPapers(papers: ExamPaper[], sections: Map<string, Section>): TimetableGroup[] {
  const groups = new Map<string, TimetableGroup>();
  for (const p of papers) {
    const section = sections.get(p.sectionId);
    const classId = section?.classId ?? p.sectionId;
    const key = `${classId}|${p.subjectId}|${p.component ?? ""}`;
    let g = groups.get(key);
    if (!g) {
      g = {
        key,
        classId,
        className: section?.class?.className ?? "Class",
        classOrder: section?.class?.classOrder ?? 0,
        title: p.component ? `${p.subject.subjectName} · ${componentLabel(p.component)}` : p.subject.subjectName,
        sectionNames: [],
        papers: [],
        initial: slotOf(p),
        differs: false
      };
      groups.set(key, g);
    }
    g.papers.push(p);
    g.sectionNames.push(p.section.sectionName);
    if (!sameSlot(g.initial, slotOf(p))) g.differs = true;
  }
  return [...groups.values()]
    .map(g => ({ ...g, sectionNames: g.sectionNames.sort() }))
    .sort(
      (a, b) => a.classOrder - b.classOrder || a.className.localeCompare(b.className) || a.title.localeCompare(b.title)
    );
}

/* Every paper once, as the API takes it */
export const timetableBody = (groups: TimetableGroup[], slots: Record<string, Slot>): TimetableRow[] =>
  groups.flatMap(g => g.papers.map(p => ({ paperId: p.id, ...slots[g.key]! })));

/* Client checks, keyed `${group.key}.examDate` etc.; closed: why a date is closed ("Weekly off") */
export function validateTimetable(
  groups: TimetableGroup[],
  slots: Record<string, Slot>,
  closed: (date: string) => string | null
) {
  const e: Record<string, string> = {};
  for (const g of groups) {
    const s = slots[g.key];
    if (!s?.examDate) e[`${g.key}.examDate`] = "Pick the day";
    else {
      const why = closed(s.examDate);
      if (why) e[`${g.key}.examDate`] = `School closed: ${why}`;
    }
    if (!s?.startTime) e[`${g.key}.startTime`] = "Start";
    if (!s?.endTime) e[`${g.key}.endTime`] = "End";
    else if (s.startTime && s.endTime <= s.startTime) e[`${g.key}.endTime`] = "After the start";
  }
  /* A class sits one subject at a time */
  const byClassDay = new Map<string, TimetableGroup[]>();
  for (const g of groups) {
    const s = slots[g.key];
    if (!s?.examDate || !s.startTime || !s.endTime) continue;
    const k = `${g.classId}|${s.examDate}`;
    for (const other of byClassDay.get(k) ?? []) {
      const o = slots[other.key]!;
      if (s.startTime < o.endTime && s.endTime > o.startTime) e[`${g.key}.startTime`] ??= `Same time as ${other.title}`;
    }
    byClassDay.set(k, [...(byClassDay.get(k) ?? []), g]);
  }
  return e;
}
