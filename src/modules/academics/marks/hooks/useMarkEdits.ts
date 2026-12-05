import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage, isApiError, isVersionConflict } from "@/common/api";
import { useToast, useUnsavedGuard } from "@/common/ui";
import type { ExamPaper } from "../../exams/api/exams";
import { clearMark, MARKS_PATH, recordMarks, type MarkEntry } from "../api/marks";
import { cellKey, cellProblem, EMPTY_CELL, entryOf, isCleared, sameCell, type Cell } from "../utils/cells";
import type { GridStudent } from "../components/MarksGrid";

const BULK_MAX = 500;

/* Every refused entry of a bulk save: "marks.3" (422, a rule) or "marks.3.field" (400) -> Map(3 -> why) */
const entryErrors = (err: unknown): Map<number, string> => {
  const out = new Map<number, string>();
  if (!isApiError(err)) return out;
  for (const d of err.details) {
    const m = /^marks\.(\d+)(?:\.(.+))?$/.exec(d.field);
    if (m && !out.has(Number(m[1]))) out.set(Number(m[1]), m[2] ? `${m[2]} ${d.message}` : d.message);
  }
  return out;
};

type Saved = { cells: Record<string, Cell>; ids: Record<string, string>; versions: Record<string, string> };

/* The grid's edits on top of what is saved: their problems, the rows' error lines, and saving
   them all at once (all or nothing per chunk, every refused entry marked on its row) */
export function useMarkEdits({
  originals,
  saved,
  paperById,
  gradeList,
  allPapers,
  students
}: {
  originals: Record<string, Cell>;
  saved: Saved | undefined;
  paperById: Map<string, ExamPaper>;
  gradeList: string[] | null;
  /* Every paper of the section shows: a row's line names the paper's subject */
  allPapers: boolean;
  students: GridStudent[];
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const [edits, setEdits] = useState<Record<string, Cell>>({});
  const [serverRowErrors, setServerRowErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const cells = useMemo(() => ({ ...originals, ...edits }), [originals, edits]);

  const dirtyKeys = Object.keys(edits).filter(k => !sameCell(edits[k], originals[k]));
  /* Another page or tab would drop the typed marks: ask first (another exam or section asks below) */
  useUnsavedGuard(dirtyKeys.length > 0, { blockSearchChanges: false });
  const problems = useMemo(() => {
    const out: Record<string, string> = {};
    for (const key of Object.keys(edits)) {
      if (sameCell(edits[key], originals[key])) continue;
      const p = paperById.get(key.split(":")[1]!);
      if (!p) continue;
      const problem = cellProblem(p, edits[key]!, originals[key], p.gradingType === "GRADE" ? gradeList : null);
      if (problem) out[key] = problem;
    }
    return out;
  }, [edits, originals, paperById, gradeList]);

  /* A row's line: the server's refusal, else the first problem in the row */
  const rowErrors = useMemo(() => {
    const out: Record<string, string> = { ...serverRowErrors };
    for (const [key, problem] of Object.entries(problems)) {
      const [studentId, pid] = key.split(":") as [string, string];
      if (out[studentId]) continue;
      const p = paperById.get(pid);
      out[studentId] = allPapers && p ? `${p.subject.subjectCode}: ${problem}` : problem;
    }
    return out;
  }, [problems, serverRowErrors, paperById, allPapers]);

  const change = (studentId: string, pid: string, patch: Partial<Cell>) => {
    const key = cellKey(studentId, pid);
    setEdits(prev => ({
      ...prev,
      [key]: { ...(prev[key] ?? originals[key] ?? EMPTY_CELL), ...patch }
    }));
    setServerRowErrors(prev => {
      if (!prev[studentId]) return prev;
      const next = { ...prev };
      delete next[studentId];
      return next;
    });
    setFormError(null);
  };

  /* Drop every unsaved edit and its errors */
  const reset = () => {
    setEdits({});
    setServerRowErrors({});
    setFormError(null);
  };

  const save = async () => {
    setFormError(null);
    setServerRowErrors({});
    if (Object.keys(problems).length) {
      setFormError(
        `Fix the ${Object.keys(problems).length === 1 ? "entry" : `${Object.keys(problems).length} entries`} marked in red first. Nothing was saved.`
      );
      return;
    }
    /* Entries to save, and saved entries emptied (cleared after the saves went through) */
    const cleared = dirtyKeys.filter(k => isCleared(edits[k], originals[k]));
    const keys = dirtyKeys.filter(k => !cleared.includes(k));
    /* What was sent: a cell typed into again while saving stays an edit */
    const sent: Record<string, Cell> = Object.fromEntries(dirtyKeys.map(k => [k, edits[k]!]));
    const entries: MarkEntry[] = keys.map(k => {
      const [studentId, pid] = k.split(":") as [string, string];
      return { ...entryOf(studentId, paperById.get(pid)!, edits[k]!), version: saved?.versions[k] ?? null };
    });
    setSaving(true);
    const savedKeys: string[] = [];
    let failed = false;
    try {
      for (let at = 0; at < entries.length; at += BULK_MAX) {
        const chunk = entries.slice(at, at + BULK_MAX);
        try {
          const res = await recordMarks(chunk);
          savedKeys.push(...keys.slice(at, at + BULK_MAX));
          toast.success(res.message);
        } catch (err) {
          /* Every refused entry is marked on its row (a row shows its first one) */
          const refused = entryErrors(err);
          const byStudent: Record<string, string> = {};
          for (const [i, why] of refused) {
            const entry = chunk[i];
            if (!entry || byStudent[entry.studentId]) continue;
            const p = paperById.get(entry.examPaperId);
            byStudent[entry.studentId] = allPapers && p ? `${p.subject.subjectCode}: ${why}` : why;
          }
          setServerRowErrors(byStudent);
          const what = savedKeys.length
            ? `The first ${savedKeys.length} entries were saved; the rest were not.`
            : "Nothing was saved.";
          if (isVersionConflict(err)) {
            /* Someone else saved some of these meanwhile: load their marks under the typed ones
               (kept), so the red rows show what changed and saving again applies these over them */
            await qc.invalidateQueries({
              predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(MARKS_PATH)
            });
            setFormError(
              `${refused.size} ${refused.size === 1 ? "entry was" : "entries were"} changed by someone else while you were typing (marked in red). ${what} Your entries are kept and their latest marks are loaded: check the red rows, then save again to keep yours.`
            );
          } else
            setFormError(
              refused.size
                ? `${refused.size} ${refused.size === 1 ? "entry was" : "entries were"} refused (marked in red). ${what}`
                : `${errorMessage(err).replace(/\.$/, "")}. ${what}`
            );
          failed = true;
          break;
        }
      }
      /* Clear the emptied entries one by one, once every save went through */
      let removed = 0;
      for (const k of failed ? [] : cleared) {
        const id = saved?.ids[k];
        if (!id) continue;
        try {
          await clearMark(id);
          savedKeys.push(k);
          removed++;
        } catch (err) {
          const student = students.find(s => s.studentId === k.split(":")[0]);
          setFormError(
            `${student ? `${student.name}: ` : ""}${errorMessage(err).replace(/\.$/, "")}. The entries before it were saved.`
          );
          break;
        }
      }
      if (removed) toast.success(`${removed} ${removed === 1 ? "entry" : "entries"} cleared`);
    } finally {
      /* Reload what is saved first, then drop the saved edits, so the grid never shows the old marks */
      if (savedKeys.length) {
        await qc.invalidateQueries({
          predicate: q =>
            typeof q.queryKey[0] === "string" &&
            (q.queryKey[0].startsWith(MARKS_PATH) || q.queryKey[0].startsWith("/academics/report-cards"))
        });
        setEdits(prev => {
          const next = { ...prev };
          for (const k of savedKeys) if (sameCell(next[k], sent[k])) delete next[k];
          return next;
        });
      }
      setSaving(false);
    }
  };

  return { cells, dirtyKeys, problems, rowErrors, formError, saving, change, reset, save };
}
