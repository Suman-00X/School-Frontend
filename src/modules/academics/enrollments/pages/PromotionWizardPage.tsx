/* AC-12 · Bulk promotion: promote a whole section into the next year, with per-student
   exceptions (repeat, leave, another section). One request at the end, all or nothing. */
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { errorMessage } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useCapacityOverride } from "@/common/components/capacity-override";
import { useApiList, useApiMutation } from "@/common/hooks";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  FormActions,
  Page,
  PageHeader,
  Stepper,
  useConfirm,
  useToast
} from "@/common/ui";
import { formatDate, todayIso } from "@/common/utils/format";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import { sectionTitle } from "../../shared/utils/sectionTitle";
import { ENROLLMENTS_PAGE } from "../../shared/utils/paths";
import {
  ENROLLMENTS_PATH,
  PROMOTIONS_PATH,
  promoteSection,
  undoPromotion,
  type PromotionBatch,
  studentLabel,
  useRoster,
  useYearSections,
  type BulkPromotionResult,
  type Enrollment,
  type PromotionAction,
  type PromotionOverride
} from "../api/enrollments";
import { useTargetYears } from "../hooks/useTargetYears";
import { DEFAULT_CHOICE, type Choice } from "../components/promotion/choices";
import { PromotionResult } from "../components/promotion/PromotionResult";
import { RecentPromotions } from "../components/promotion/RecentPromotions";
import { ReviewStep } from "../components/promotion/ReviewStep";
import { SectionsStep } from "../components/promotion/SectionsStep";
import { StudentsStep } from "../components/promotion/StudentsStep";
import "../../shared/components/setup.css";

const STEPS = ["Sections", "Students", "Review"];

export default function PromotionWizardPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [search] = useSearchParams();
  const { selected: year, readOnly } = useAcademicYear();
  const sourceSections = useSectionOptions();
  const targets = useTargetYears();
  const [step, setStep] = useState(0);
  const [fromSection, setFromSection] = useState(search.get("from") ?? "");
  const [toYear, setToYear] = useState(targets.defaultId);
  const [toSection, setToSection] = useState("");
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<BulkPromotionResult | null>(null);
  const roster = useRoster(fromSection);
  const targetSections = useYearSections(toYear);
  const run = useApiMutation(promoteSection, { invalidate: [ENROLLMENTS_PATH] });
  const undo = useApiMutation(undoPromotion, { invalidate: [ENROLLMENTS_PATH] });
  const capacity = useCapacityOverride();
  /* Promotions out of the header's year: each can be undone as a whole (AUD-061) */
  const promotions = useApiList<PromotionBatch>(PROMOTIONS_PATH, { limit: 10 });
  /* Before the year ends: the students stay in this year's registers until the new year is current */
  const early = !!year && todayIso() <= year.endDate;

  const students = useMemo(
    () =>
      (roster.data ?? [])
        .filter(e => e.status === "ACTIVE")
        .sort((a, b) => (a.rollNumber ?? "").localeCompare(b.rollNumber ?? "", undefined, { numeric: true })),
    [roster.data]
  );
  const source = sourceSections.byId.get(fromSection);
  const target = targetSections.byId.get(toSection);
  const toYearName = targets.options.find(o => o.value === toYear)?.label ?? "the next year";
  const choiceOf = (e: Enrollment): Choice => choices[e.studentId] ?? DEFAULT_CHOICE;
  const counts = students.reduce(
    (c, e) => {
      c[choiceOf(e).action]++;
      return c;
    },
    { PROMOTE: 0, REPEAT: 0, LEAVE: 0 } as Record<PromotionAction, number>
  );

  if (readOnly)
    return (
      <Page>
        <PageHeader
          title="Promote a section"
          breadcrumbs={[{ label: "Enrollments", to: ENROLLMENTS_PAGE }, { label: "Promote a section" }]}
        />
        <Card>
          <EmptyState
            title={`${year?.yearName ?? "This year"} is archived`}
            message="Pick a year that isn't archived in the header to promote its sections."
          />
        </Card>
      </Page>
    );

  const set = (studentId: string, patch: Partial<Choice>) =>
    setChoices(c => ({ ...c, [studentId]: { ...(c[studentId] ?? DEFAULT_CHOICE), ...patch } }));

  const next = () => {
    setMessage(null);
    if (step === 0) {
      if (!fromSection || !toYear || !toSection)
        return setMessage("Pick the section, the year and the section they move to.");
      if (!students.length)
        return setMessage(`${source ? sectionTitle(source) : "The section"} has no active students to promote.`);
    }
    if (step === 1) {
      const missing = students.find(e => choiceOf(e).action === "REPEAT" && !choiceOf(e).toSectionId);
      if (missing) return setMessage(`Pick the section ${studentLabel(missing)} repeats in.`);
    }
    setStep(s => s + 1);
  };

  const submit = async () => {
    setMessage(null);
    const overrides: PromotionOverride[] = students
      .map(e => ({ e, c: choiceOf(e) }))
      .filter(({ c }) => c.action !== "PROMOTE" || (c.toSectionId && c.toSectionId !== toSection))
      .map(({ e, c }) => ({
        studentId: e.studentId,
        action: c.action,
        ...(c.action !== "LEAVE" && c.toSectionId ? { toSectionId: c.toSectionId } : {})
      }));
    const here = source ? sectionTitle(source) : "the section";
    const ok = await confirm({
      title: `Promote ${here} into ${toYearName}?`,
      message: early
        ? `${counts.PROMOTE} promoted, ${counts.REPEAT} repeating, ${counts.LEAVE} leaving. ${year?.yearName} runs until ${formatDate(year!.endDate)}: the students are enrolled in ${toYearName} now and stay in ${here} (attendance, marks, fees) until ${toYearName} becomes the current year; leavers leave then. You can undo this promotion.`
        : `${counts.PROMOTE} promoted, ${counts.REPEAT} repeating, ${counts.LEAVE} leaving. Their ${year?.yearName ?? ""} enrollments close (marked left); leavers' transport seats and hostel beds end. You can undo this promotion.`,
      confirmLabel: early ? "Promote early" : "Promote",
      tone: "primary"
    });
    if (!ok) return;
    const send = (capacityOverrideReason?: string) =>
      run.mutate(
        {
          fromSectionId: fromSection,
          toAcademicYearId: toYear,
          toSectionId: toSection,
          overrides,
          ...(early && { confirmEarly: true }),
          ...(capacityOverrideReason && { capacityOverrideReason })
        },
        {
          onSuccess: res => {
            toast.success(res.message || "Section promoted");
            setResult(res.data);
          },
          /* A full target section: an administrator may place the students anyway, with a reason */
          onError: async err => {
            const reason = await capacity.ask(err);
            if (reason) return send(reason);
            setMessage(errorMessage(err));
          }
        }
      );
    send();
  };

  const undoBatch = async (batchId: string, what: string) => {
    const ok = await confirm({
      title: `Undo the promotion of ${what}?`,
      message:
        "Their new enrollments are removed and their enrollments in this year are open again, as before the promotion. Refused once the new year has their attendance, marks or invoices.",
      confirmLabel: "Undo promotion"
    });
    if (!ok) return false;
    try {
      const res = await undo.mutateAsync(batchId);
      toast.success(res.message);
      return true;
    } catch (err) {
      toast.error(err);
      return false;
    }
  };

  const crumbs = [{ label: "Enrollments", to: ENROLLMENTS_PAGE }, { label: "Promote a section" }];

  if (result)
    return (
      <PromotionResult
        result={result}
        students={students}
        sourceName={source ? sectionTitle(source) : null}
        yearName={year?.yearName}
        toYearName={toYearName}
        crumbs={crumbs}
        rosterLink={`${ENROLLMENTS_PAGE}?section=${fromSection}`}
        undoing={undo.isPending}
        onUndo={() =>
          void undoBatch(result.promotionBatchId!, source ? sectionTitle(source) : "this section").then(done => {
            if (done) {
              setResult(null);
              setStep(0);
            }
          })
        }
        onAnother={() => {
          setResult(null);
          setStep(0);
          setFromSection("");
          setChoices({});
        }}
      />
    );

  const sectionName = (id: string) => {
    const s = sourceSections.byId.get(id);
    return s ? sectionTitle(s) : null;
  };

  return (
    <Page>
      <PageHeader
        title="Promote a section"
        subtitle={`From ${year?.yearName ?? "this year"} into another year, one section at a time`}
        breadcrumbs={crumbs}
      />
      <Stepper steps={STEPS} current={step} onStepClick={setStep} />
      {capacity.dialog}
      {step === 0 && (promotions.rows?.length ?? 0) > 0 && (
        <RecentPromotions
          rows={promotions.rows ?? []}
          yearName={year?.yearName ?? "this year"}
          sectionName={sectionName}
          undoingId={undo.isPending ? (undo.variables ?? null) : null}
          onUndo={(batchId, what) => void undoBatch(batchId, what)}
        />
      )}
      {step === 0 && (
        <SectionsStep
          yearName={year?.yearName ?? "this year"}
          yearOptions={targets.options}
          fromSection={fromSection}
          toYear={toYear}
          toSection={toSection}
          fromHint={
            roster.data
              ? `${students.length} active student${students.length === 1 ? "" : "s"}`
              : "Every active student is listed next"
          }
          sectionOptions={targetSections.options}
          sectionsLoading={targetSections.isLoading}
          onFromSection={id => {
            setFromSection(id);
            setChoices({});
          }}
          onToYear={id => {
            setToYear(id);
            setToSection("");
            setChoices({});
          }}
          onToSection={setToSection}
        />
      )}
      {step === 1 && (
        <StudentsStep
          title={`${source ? sectionTitle(source) : "Students"} → ${target ? sectionTitle(target) : toYearName}`}
          students={students}
          loading={roster.isLoading}
          sectionOptions={targetSections.options}
          defaultSection={target ? sectionTitle(target) : null}
          choiceOf={choiceOf}
          onChange={set}
        />
      )}
      {step === 2 && (
        <ReviewStep
          counts={counts}
          students={students}
          choiceOf={choiceOf}
          targetName={target ? sectionTitle(target) : null}
          sourceName={source ? sectionTitle(source) : "the section"}
          yearName={year?.yearName ?? ""}
          toYearName={toYearName}
        />
      )}
      <FormActions error={message}>
        {step > 0 ? (
          <Button onClick={() => setStep(s => s - 1)} disabled={run.isPending}>
            Back
          </Button>
        ) : (
          <ButtonLink to={ENROLLMENTS_PAGE}>Cancel</ButtonLink>
        )}
        {step < 2 ? (
          <Button variant="primary" onClick={next} disabled={!targets.options.length}>
            Next
          </Button>
        ) : (
          <Button variant="primary" icon={<ArrowUpRight />} loading={run.isPending} onClick={() => void submit()}>
            Promote {students.length} student{students.length === 1 ? "" : "s"}
          </Button>
        )}
      </FormActions>
    </Page>
  );
}
