import { useState } from "react";
import type { Exam } from "../../exams/api/exams";
import { validateExamRules, valuesFor, type ExamRuleValues, type SittingRow } from "../utils/examTimetable";

/* The exam timetable generator's rules form: values, field errors and the edits on them */
export function useExamRules(exam: Exam) {
  const [values, setValues] = useState<ExamRuleValues>(() => valuesFor(exam));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof ExamRuleValues>(key: K, value: ExamRuleValues[K]) =>
    setValues(v => ({ ...v, [key]: value }));
  const setSitting = (key: string, patch: Partial<SittingRow>) =>
    setValues(v => ({ ...v, sessions: v.sessions.map(s => (s.key === key ? { ...s, ...patch } : s)) }));
  const removeSitting = (key: string) =>
    setValues(v => {
      const sessions = v.sessions.filter(s => s.key !== key);
      return { ...v, sessions, maxPapersPerDay: String(Math.min(Number(v.maxPapersPerDay), sessions.length)) };
    });

  const validate = () => {
    const e = validateExamRules(exam, values);
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return { values, setValues, errors, setErrors, set, setSitting, removeSitting, validate };
}

export type ExamRules = ReturnType<typeof useExamRules>;
