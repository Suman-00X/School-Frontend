/* AC-14 · Marks entry: pick an exam and a section, then one paper's roster or every paper of the
   section as a grid; save the whole grid at once (all or nothing, every refused entry marked).
   Emptying a saved entry clears it on save. */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PenLine, Save, Undo2 } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  FormActions,
  PageHeader,
  SkeletonBlock,
  useConfirm
} from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { useNoAdmitCard } from "../../admit-cards";
import { paperTitle, timeRange } from "../../exams/api/exams";
import { MarksGrid, type GridPaper, type GridStudent } from "../components/MarksGrid";
import { MarksFilters } from "../components/MarksFilters";
import { StudentMarksDrawer } from "../components/StudentMarksDrawer";
import { useMarkEdits } from "../hooks/useMarkEdits";
import { useMarksData } from "../hooks/useMarksData";
import "../marks.css";

type View = "paper" | "all";

export default function MarksEntryPage() {
  const confirm = useConfirm();
  const { readOnly, selected: year } = useAcademicYear();
  const [search, setSearch] = useSearchParams();
  const examId = search.get("examId") ?? "";
  const sectionId = search.get("sectionId") ?? "";
  const view: View = search.get("view") === "all" ? "all" : "paper";
  const setQuery = (patch: Record<string, string>) =>
    setSearch(
      prev => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true }
    );

  const data = useMarksData(examId, sectionId, search.get("paperId"));
  const {
    exams,
    examsLoading,
    exam,
    papers,
    teaching,
    sectionChoices,
    sectionPapers,
    paperId,
    paper,
    roster,
    students,
    saved,
    originals,
    gradeList
  } = data;
  const [studentView, setStudentView] = useState<GridStudent | null>(null);
  const noCard = useNoAdmitCard(examId, sectionId);
  const edits = useMarkEdits({
    originals,
    saved: saved.data,
    paperById: data.paperById,
    gradeList,
    allPapers: view === "all",
    students
  });
  const { cells, dirtyKeys, problems, rowErrors, formError, saving, change } = edits;

  /* Leaving the exam or section drops unsaved edits: ask first */
  const guard = async (run: () => void) => {
    if (dirtyKeys.length) {
      const ok = await confirm({
        title: `Discard ${dirtyKeys.length} unsaved change${dirtyKeys.length === 1 ? "" : "s"}?`,
        message: "The marks you typed in this grid haven't been saved yet.",
        confirmLabel: "Discard changes"
      });
      if (!ok) return;
    }
    edits.reset();
    run();
  };

  const discard = async () => {
    const ok = await confirm({
      title: `Discard ${dirtyKeys.length} unsaved change${dirtyKeys.length === 1 ? "" : "s"}?`,
      message: "The grid goes back to the marks that are saved.",
      confirmLabel: "Discard changes"
    });
    if (!ok) return;
    edits.reset();
  };

  const gridPapers: GridPaper[] = (view === "paper" ? (paper ? [paper] : []) : sectionPapers).map(p => ({
    paper: p,
    grades: p.gradingType === "GRADE" ? gradeList : null,
    canEdit: !readOnly
  }));

  const examOptions = exams.map(e => ({
    value: e.id,
    label: e.examName,
    description: e.resultsPublishedAt ? "Results published" : undefined
  }));
  const sectionOptions = sectionChoices.map(s => ({
    value: s.id,
    label: s.label
  }));
  const paperOptions = sectionPapers.map(p => ({
    value: p.id,
    label: paperTitle(p),
    description: p.displayCode
  }));

  /* One fixed line above the grid: the published warning, else the paper's facts */
  const note = !exam
    ? ""
    : exam.resultsPublishedAt
      ? "Results are published. Changes reach families only after a new version is published (Report cards & publishing)."
      : view === "paper" && paper
        ? [
            paper.displayCode,
            paper.gradingType === "GRADE"
              ? "graded"
              : `out of ${paper.maxMarks}${paper.passMarks !== null ? `, pass ${paper.passMarks}` : ""}`,
            paper.examDate && formatDate(paper.examDate),
            timeRange(paper)
          ]
            .filter(Boolean)
            .join(" · ")
        : `${sectionPapers.length} paper${sectionPapers.length === 1 ? "" : "s"}. Tab moves across, Enter moves down.`;

  const body = () => {
    if (!examId)
      return (
        <EmptyState
          icon={<PenLine />}
          title="Pick an exam and a section"
          message={
            examsLoading
              ? "Loading exams…"
              : exams.length
                ? "Then enter marks for one paper, or for every paper of the section at once."
                : `No exams in ${year?.yearName ?? "this year"} yet.`
          }
        />
      );
    if (papers.error) return <ErrorState error={papers.error} onRetry={() => void papers.refetch()} />;
    if (papers.isLoading || teaching.isLoading) return <SkeletonBlock lines={6} />;
    if (!sectionChoices.length)
      return (
        <EmptyState
          icon={<PenLine />}
          title="No papers to mark in this exam"
          message={
            teaching.teacher
              ? "None of the subjects you teach has a paper in this exam yet."
              : "Add papers to the exam first."
          }
          actions={<ButtonLink to={`/academics/exams/${examId}`}>Open the exam</ButtonLink>}
        />
      );
    if (!sectionId)
      return (
        <EmptyState
          icon={<PenLine />}
          title="Pick a section"
          message={`${sectionChoices.length} section${sectionChoices.length === 1 ? "" : "s"} sit papers you can mark.`}
        />
      );
    if (roster.error) return <ErrorState error={roster.error} onRetry={() => void roster.refetch()} />;
    if (saved.error) return <ErrorState error={saved.error} onRetry={() => void saved.refetch()} />;
    if (roster.isLoading || (students.length > 0 && saved.isLoading)) return <SkeletonBlock lines={8} />;
    if (!students.length)
      return <EmptyState title="No students in this section" message="Enroll students in the section first." />;
    if (!gridPapers.length) return <EmptyState title="No paper picked" />;
    return (
      <MarksGrid
        students={students}
        papers={gridPapers}
        cells={cells}
        originals={originals}
        onChange={change}
        rowErrors={rowErrors}
        cellErrors={problems}
        readOnly={readOnly}
        detail={view === "paper"}
        onOpenStudent={id => setStudentView(students.find(s => s.studentId === id) ?? null)}
        noCard={noCard}
      />
    );
  };

  const showActions = !!examId && !!sectionId && students.length > 0 && !readOnly;
  const status =
    formError ?? (dirtyKeys.length ? `${dirtyKeys.length} unsaved change${dirtyKeys.length === 1 ? "" : "s"}` : null);

  return (
    <div className="stack">
      <PageHeader title="Marks entry" subtitle="Marks, grades and absences for an exam, one section at a time." />
      <Card flush>
        <MarksFilters
          examId={examId}
          sectionId={sectionId}
          paperId={paperId}
          allPapers={view === "all"}
          examsLoading={examsLoading}
          examOptions={examOptions}
          sectionOptions={sectionOptions}
          paperOptions={paperOptions}
          onExam={id =>
            void guard(() =>
              setQuery({
                examId: id,
                sectionId: "",
                paperId: ""
              })
            )
          }
          onSection={id => void guard(() => setQuery({ sectionId: id, paperId: "" }))}
          onAllPapers={all => setQuery({ view: all ? "all" : "" })}
          onPaper={id => setQuery({ paperId: id })}
        />
        <div className={`mg-note${exam?.resultsPublishedAt ? " is-warning" : ""}`} title={note}>
          {note}
        </div>
        {body()}
        {showActions && (
          <div className="mg-actions">
            <FormActions
              error={
                formError ? (
                  status
                ) : (
                  <span className="muted" style={{ fontWeight: 400 }}>
                    {status}
                  </span>
                )
              }
            >
              <Button icon={<Undo2 />} disabled={!dirtyKeys.length || saving} onClick={() => void discard()}>
                Discard
              </Button>
              <Button
                variant="primary"
                icon={<Save />}
                loading={saving}
                disabled={!dirtyKeys.length}
                onClick={() => void edits.save()}
              >
                Save marks
              </Button>
            </FormActions>
          </div>
        )}
        {!readOnly && examId && sectionId && students.length > 0 && (
          <div className="mg-legend small muted">
            In a marks cell, type only <kbd>A</kbd> absent · <kbd>M</kbd> medical · <kbd>E</kbd> exempt, then{" "}
            <kbd>Enter</kbd> · <kbd>Delete</kbd> clears it · <kbd>Enter</kbd> next student
          </div>
        )}
      </Card>
      {exam && (
        <StudentMarksDrawer
          open={!!studentView}
          studentId={studentView?.studentId ?? null}
          name={studentView?.name ?? ""}
          examId={exam.id}
          examName={exam.examName}
          onClose={() => setStudentView(null)}
        />
      )}
    </div>
  );
}
