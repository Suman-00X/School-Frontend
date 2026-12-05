import type { Exam, ExamPaper } from "../../exams/api/exams";
import type { ExamAlign, ExamRequest, ExamSpread } from "../api/scheduling";

export type SittingRow = { key: string; name: string; startTime: string; endTime: string };

/* The exam timetable generator's rules, as edited */
export type ExamRuleValues = {
  startDate: string;
  endDate: string;
  sessions: SittingRow[];
  maxPapersPerDay: string;
  minGapDays: string;
  align: ExamAlign;
  spread: ExamSpread;
  restDayBefore: string[];
  keepScheduled: boolean;
  /* Not edited here: carried over from an earlier draft's rules */
  carried: Pick<ExamRequest, "durations" | "avoidDates">;
};

let seq = 0;
export const sittingRow = (s: { name: string; startTime: string; endTime: string }): SittingRow => ({ key: `s${++seq}`, ...s });

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");
export const isScheduled = (p: ExamPaper) => !!(p.examDate && p.startTime && p.endTime);

export const valuesFor = (exam: Exam, request?: ExamRequest): ExamRuleValues => ({
  startDate: request?.startDate ?? exam.startDate ?? "",
  endDate: request?.endDate ?? exam.endDate ?? "",
  sessions: (request?.sessions?.length ? request.sessions : [{ name: "Morning", startTime: "09:30", endTime: "12:30" }]).map(sittingRow),
  maxPapersPerDay: String(request?.maxPapersPerDay ?? 1),
  minGapDays: String(request?.minGapDays ?? 0),
  align: request?.align ?? "CLASS",
  spread: request?.spread ?? "EVEN",
  restDayBefore: request?.restDayBefore ?? [],
  keepScheduled: request?.keepScheduled ?? false,
  carried: { durations: request?.durations, avoidDates: request?.avoidDates }
});

/* The field errors of the rules (a sitting's fields are keyed sessions.<row key>.<field>) */
export const validateExamRules = (exam: Exam, values: ExamRuleValues): Record<string, string> => {
  const e: Record<string, string> = {};
  if (!values.startDate) e.startDate = exam.startDate ? "Pick the first day" : "The exam has no dates: pick the first day";
  if (!values.endDate) e.endDate = exam.endDate ? "Pick the last day" : "The exam has no dates: pick the last day";
  if (values.startDate && values.endDate && values.endDate < values.startDate) e.endDate = "On or after the first day";
  values.sessions.forEach((s, i) => {
    if (!s.name.trim()) e[`sessions.${s.key}.name`] = "Name the sitting";
    if (!s.startTime) e[`sessions.${s.key}.startTime`] = "Pick the start";
    if (!s.endTime) e[`sessions.${s.key}.endTime`] = "Pick the end";
    else if (s.startTime && s.endTime <= s.startTime) e[`sessions.${s.key}.endTime`] = "After the start";
    const before = values.sessions[i - 1];
    if (before?.endTime && s.startTime && s.startTime < before.endTime) e[`sessions.${s.key}.startTime`] = `After ${before.name || "the sitting before"} ends`;
  });
  return e;
};

/* The generate request for the rules */
export const examRequestOf = (exam: Exam, values: ExamRuleValues): ExamRequest => ({
  examId: exam.id,
  startDate: values.startDate,
  endDate: values.endDate,
  sessions: values.sessions.map(s => ({ name: s.name.trim(), startTime: s.startTime, endTime: s.endTime })),
  maxPapersPerDay: Number(values.maxPapersPerDay),
  minGapDays: Number(values.minGapDays),
  align: values.align,
  spread: values.spread,
  restDayBefore: values.restDayBefore,
  keepScheduled: values.keepScheduled,
  ...(values.carried.durations?.length && { durations: values.carried.durations }),
  ...(values.carried.avoidDates?.length && { avoidDates: values.carried.avoidDates })
});
