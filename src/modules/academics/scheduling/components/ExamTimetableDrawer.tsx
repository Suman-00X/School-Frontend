import { useCallback, useMemo, useState } from "react";
import { CalendarClock, Check, RefreshCw, SlidersHorizontal, Trash2 } from "lucide-react";
import { errorMessage } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiMutation } from "@/common/hooks";
import { Button, Drawer, ErrorState, SkeletonBlock, useConfirm, useToast } from "@/common/ui";
import { formatDateTime, plural } from "@/common/utils/format";
import { useAdmitCardsIssued } from "../../admit-cards";
import { EXAMS_PATH, useExamPapers, type Exam, type ExamPaper } from "../../exams/api/exams";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import { sectionTitle } from "../../shared/utils/sectionTitle";
import {
  applyRun,
  discardRun,
  generateExamTimetable,
  runPath,
  SCHEDULING_PATH,
  useRuns,
  withoutSeed,
  type ExamRequest,
  type ExamRun
} from "../api/scheduling";
import { useExamRules } from "../hooks/useExamRules";
import { examRequestOf, isScheduled, valuesFor } from "../utils/examTimetable";
import { ExamDraft } from "./exam-timetable/ExamDraft";
import { ExamRulesForm } from "./exam-timetable/ExamRulesForm";
import "./scheduling.css";

/* AC-13 › Generate timetable: plan the exam's papers over its days (sittings a day, papers a day,
   free days between, which sections sit together), look at the draft date by date, then apply it.
   Applying sets every paper's date and time through the exam's calendar event. */
export function ExamTimetableDrawer({ open, exam, onClose }: { open: boolean; exam: Exam; onClose: () => void }) {
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const toast = useToast();
  const confirm = useConfirm();
  const papers = useExamPapers(open ? exam.id : null);
  const { byId: sectionsById } = useSectionOptions(open);
  const latest = useRuns(
    { kind: "EXAM_TIMETABLE", examId: exam.id, limit: 1 },
    { enabled: open, academicYearId: exam.academicYearId }
  );
  const rules = useExamRules(exam);
  const { setValues, setErrors } = rules;
  const [status, setStatus] = useState<string | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const run = useApiGet<ExamRun>(runId ? runPath(runId) : null);
  const invalidate = [SCHEDULING_PATH, EXAMS_PATH, "/academics/calendar"];
  const generate = useApiMutation(generateExamTimetable, { invalidate: [SCHEDULING_PATH] });
  const apply = useApiMutation(applyRun, { invalidate });
  const discard = useApiMutation(discardRun, { invalidate: [SCHEDULING_PATH] });
  const canApply = can("academics.scheduling.apply") && !readOnly;
  const canGenerate = can("academics.scheduling.generate") && !readOnly;

  /* Opening the drawer (or another exam in it) starts from that exam's rules */
  const openFor = open ? exam.id : null;
  const [shownFor, setShownFor] = useState(openFor);
  if (shownFor !== openFor) {
    setShownFor(openFor);
    if (openFor !== null) {
      setValues(valuesFor(exam));
      setErrors({});
      setStatus(null);
      setRunId(null);
    }
  }

  const paperById = useMemo(() => new Map((papers.data ?? []).map(p => [p.id, p])), [papers.data]);
  const subjectOptions = useMemo(() => {
    const names = new Map<string, string>();
    for (const p of papers.data ?? []) names.set(p.subjectId, p.subject.subjectName);
    return [...names.entries()]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [papers.data]);
  const scheduled = (papers.data ?? []).filter(isScheduled).length;
  const sectionName = useCallback(
    (p: ExamPaper) => {
      const s = sectionsById.get(p.sectionId);
      return s ? sectionTitle(s) : `Section ${p.section.sectionName}`;
    },
    [sectionsById]
  );

  const send = (body: ExamRequest) => {
    setStatus(null);
    generate.mutate(body, {
      onSuccess: res => {
        toast.success(res.message);
        setRunId(res.data.id);
      },
      onError: err => setStatus(errorMessage(err))
    });
  };

  const fail = (err: unknown) => {
    setStatus(errorMessage(err));
    toast.error(err);
  };

  const r = run.data;

  const askApply = async () => {
    if (!r) return;
    setStatus(null);
    const { changes } = r.report;
    const ok = await confirm({
      title: `Apply this timetable to ${exam.examName}?`,
      message: `Sets the date and time of ${plural(changes.schedule, "paper")}${changes.keep ? `; ${plural(changes.keep, "paper keeps its", "papers keep theirs")}` : ""}, through the exam's calendar event.${
        r.request.keepScheduled ? "" : " Dates and times set before are replaced."
      }`,
      confirmLabel: "Apply",
      tone: "primary"
    });
    if (!ok) return;
    apply.mutate(
      { runId: r.id },
      {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: fail
      }
    );
  };

  const askDiscard = async () => {
    if (!r) return;
    setStatus(null);
    const ok = await confirm({
      title: "Discard this draft?",
      message: `${r.summary}. The exam's papers don't change.`,
      confirmLabel: "Discard draft"
    });
    if (!ok) return;
    discard.mutate(r.id, {
      onSuccess: res => {
        toast.success(res.message);
        setRunId(null);
      },
      onError: fail
    });
  };

  const last = latest.data?.[0] as ExamRun | undefined;
  const busy = generate.isPending || apply.isPending || discard.isPending;

  /* ---------- the draft ---------- */
  if (runId) {
    const incomplete = r && !r.report.score.complete;
    const isDraft = r?.status === "DRAFT";
    const footerStatus =
      status ??
      (incomplete && isDraft
        ? `Only a complete draft can be applied: ${r.report.score.requiredPapers - r.report.score.placedPapers} papers have no date.`
        : null);
    return (
      <Drawer
        open={open}
        onClose={onClose}
        wide
        title={`Exam timetable · ${exam.examName}`}
        subtitle={r ? `Generated ${formatDateTime(r.createdAt)} · seed ${r.seed}` : "Draft"}
        footerStatus={footerStatus}
        footer={
          <>
            {canGenerate && (
              <Button
                icon={<SlidersHorizontal />}
                disabled={!r || busy}
                onClick={() => {
                  if (r) setValues(valuesFor(exam, r.request));
                  setStatus(null);
                  setRunId(null);
                }}
              >
                Change rules
              </Button>
            )}
            {canApply && isDraft && (
              <Button
                variant="ghost"
                icon={<Trash2 />}
                onClick={() => void askDiscard()}
                loading={discard.isPending}
                disabled={busy && !discard.isPending}
              >
                Discard
              </Button>
            )}
            {canGenerate && (
              <Button
                icon={<RefreshCw />}
                disabled={!r || (busy && !generate.isPending)}
                loading={generate.isPending}
                onClick={() => r && send(withoutSeed(r.request))}
                title="Same rules, a new search"
              >
                Try another
              </Button>
            )}
            {canApply && (
              <Button
                variant="primary"
                icon={<Check />}
                disabled={!r || !isDraft || !!incomplete || (busy && !apply.isPending)}
                loading={apply.isPending}
                onClick={() => void askApply()}
              >
                Apply
              </Button>
            )}
          </>
        }
      >
        {run.error ? (
          <ErrorState error={run.error} onRetry={() => void run.refetch()} />
        ) : !r || papers.isLoading ? (
          <SkeletonBlock lines={10} />
        ) : (
          <ExamDraft run={r} paperById={paperById} sectionName={sectionName} />
        )}
      </Drawer>
    );
  }

  /* ---------- the rules ---------- */
  return (
    <Drawer
      open={open}
      onClose={onClose}
      wide
      title={`Generate a timetable for ${exam.examName}`}
      subtitle={`${plural(papers.data?.length ?? 0, "paper")} to place · nothing changes until you apply the draft`}
      footerStatus={generate.isPending ? <span className="muted">Searching for a timetable…</span> : status}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon={<CalendarClock />}
            loading={generate.isPending}
            disabled={!canGenerate || !papers.data?.length}
            onClick={() => {
              if (rules.validate()) send(examRequestOf(exam, rules.values));
              else setStatus("Check the fields marked in red.");
            }}
          >
            Generate draft
          </Button>
        </>
      }
    >
      <ExamRulesForm
        exam={exam}
        rules={rules}
        last={last}
        subjectOptions={subjectOptions}
        scheduled={scheduled}
        onOpenRun={setRunId}
      />
    </Drawer>
  );
}

/* The exam page's "Generate timetable" button, with its drawer */
export function GenerateExamTimetableButton({ exam }: { exam: Exam }) {
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const papers = useExamPapers(exam.id);
  const carded = useAdmitCardsIssued(exam.id);
  const [open, setOpen] = useState(false);
  if (!can("academics.scheduling.generate") || readOnly) return null;
  const none = !!papers.data && papers.data.length === 0;
  /* Families hold printed cards with these dates: a new timetable would move them (U25) */
  const reason = carded
    ? "Admit cards are issued with these dates. Change a paper's date on its own instead."
    : none
      ? "Add the exam's papers first"
      : null;
  return (
    <>
      <Button
        icon={<CalendarClock />}
        onClick={() => setOpen(true)}
        disabled={none}
        title={none ? "Add the exam's papers first" : "Plan every paper's date and time"}
      >
        Generate timetable
      </Button>
      <ExamTimetableDrawer open={open} exam={exam} onClose={() => setOpen(false)} />
    </>
  );
}
