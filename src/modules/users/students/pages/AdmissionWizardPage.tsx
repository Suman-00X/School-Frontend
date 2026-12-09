import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AcademicYear } from "@/common/api";
import { CalendarRange, ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useCapacityOverride } from "@/common/components/capacity-override";
import { useApiMutation, useForm } from "@/common/hooks";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  FormActions,
  Page,
  PageHeader,
  PageLoader,
  Stepper,
  useToast,
  useUnsavedGuard
} from "@/common/ui";
import { todayIso } from "@/common/utils/format";
import { PersonFields, emptyPerson, personPayload, validatePerson } from "@/modules/users/shared";
import type { Parent } from "@/modules/users/parents";
import {
  ADMISSION_TYPES,
  STUDENTS_PATH,
  admitStudent,
  emptyStudentProfile,
  validateStudentProfile,
  type AdmissionResult,
  type Student
} from "../api/students";
import { useSections } from "../api/placement";
import { StudentProfileFields } from "../components/StudentProfileFields";
import { ParentsStep } from "../components/admission/ParentsStep";
import { EnrollmentStep } from "../components/admission/EnrollmentStep";
import { ReviewStep } from "../components/admission/ReviewStep";
import { AdmissionSuccess } from "../components/admission/AdmissionSuccess";
import {
  NO_PARENTS_MESSAGE,
  REVIEW_STEP,
  STEPS,
  cardName,
  cardsPayload,
  routeAdmissionError,
  validateCards,
  type EnrollmentValues,
  type NoGuardian,
  type ParentCard
} from "../components/admission/state";
import { ConsentsStep, admissionConsentsPayload, emptyAdmissionConsents } from "@/modules/privacy";

const FIX_FIELDS = "Please correct the highlighted fields.";

/* PE-03, in the User Management list area: student → parents → enrollment → review, then one POST
   (a single transaction) */
export default function AdmissionWizardPage() {
  /* "Admit another" starts over with a fresh wizard */
  const [run, setRun] = useState(0);
  return <AdmissionWizard key={run} onAnother={() => setRun(r => r + 1)} />;
}

function AdmissionWizard({ onAnother }: { onAnother: () => void }) {
  const { years: allYears, current, isLoading: yearsLoading, canSwitch: canReadYears } = useAcademicYear();
  const years = allYears.filter(y => !y.archivedAt);
  const defaultYear = (current && !current.archivedAt ? current : years[0]) ?? null;
  /* Prerequisite: the default year has at least one section */
  const prereq = useSections(null, defaultYear?.id, !!defaultYear);

  const loading = yearsLoading || (!!defaultYear && prereq.isLoading);
  const ready = !!defaultYear && (prereq.data?.total ?? 0) > 0;

  return (
    <Page>
      <PageHeader
        title="Admit a student"
        breadcrumbs={[{ label: "Students", to: "/users/students" }, { label: "Admit a student" }]}
      />
      {loading ? (
        <PageLoader />
      ) : ready ? (
        <Wizard years={years} defaultYearId={defaultYear!.id} onAnother={onAnother} />
      ) : (
        <Card>
          <EmptyState
            icon={<CalendarRange />}
            title="Set up the academic year and its sections first"
            message={
              !canReadYears
                ? "Admission needs read access to academic years, classes and sections."
                : defaultYear
                  ? `${defaultYear.yearName} has no sections yet. A student is admitted into a section.`
                  : "There is no open academic year. A student is admitted into a section of a year."
            }
            actions={
              <>
                <ButtonLink to="/academics/academic-years" icon={<CalendarRange />}>
                  Academic years
                </ButtonLink>
                <ButtonLink to="/academics/classes" icon={<Layers />}>
                  Classes and sections
                </ButtonLink>
              </>
            }
          />
        </Card>
      )}
    </Page>
  );
}

function Wizard({
  years,
  defaultYearId,
  onAnother
}: {
  years: AcademicYear[];
  defaultYearId: string;
  onAnother: () => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const person = useForm(emptyPerson());
  const profile = useForm({ ...emptyStudentProfile(), admissionDate: todayIso() });
  const [cards, setCards] = useState<ParentCard[]>([]);
  const [noGuardian, setNoGuardian] = useState<NoGuardian>({ on: false, reason: "" });
  const [enrollment, setEnrollment] = useState<EnrollmentValues>({
    academicYearId: defaultYearId,
    classId: "",
    sectionId: "",
    admissionType: "NEW"
  });
  const [enrollmentErrors, setEnrollmentErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AdmissionResult | null>(null);
  const [consents, setConsents] = useState(emptyAdmissionConsents);
  const admit = useApiMutation(admitStudent, { invalidate: ["/users", "/academics/enrollments"] });
  const capacity = useCapacityOverride();
  /* Leaving the page or closing the tab would drop what was typed: ask first (not once admitted) */
  const [blank] = useState(() => JSON.stringify([person.values, profile.values, enrollment]));
  useUnsavedGuard(
    !result && (cards.length > 0 || JSON.stringify([person.values, profile.values, enrollment]) !== blank)
  );

  const go = (to: number) => {
    setMessage(null);
    setStep(to);
    /* The shell's content area is the scrolling region, not the window */
    document.querySelector(".content")?.scrollTo({ top: 0 });
  };

  /* Next runs the step's own checks before moving on: true, or what to say (a message of the
     step's own, else the highlighted fields) */
  const validateStep = (s: number): true | string => {
    if (s === 0) {
      /* AUD-013: a student needs no email (they may sign in with a slip, a mobile code or not at all) */
      const pe = validatePerson(person.values, "none");
      const pr = validateStudentProfile(profile.values);
      person.setErrors(pe);
      profile.setErrors(pr);
      return (!Object.keys(pe).length && !Object.keys(pr).length) || FIX_FIELDS;
    }
    if (s === 1) {
      /* AUD-136: at least one parent or guardian, or a recorded reason why there is none */
      if (!cards.length) {
        if (!noGuardian.on) return NO_PARENTS_MESSAGE;
        if (!noGuardian.reason.trim()) {
          setNoGuardian(g => ({ ...g, error: "is required" }));
          return FIX_FIELDS;
        }
        return true;
      }
      const checked = validateCards(cards, person.values.email);
      setCards(checked.cards);
      return checked.ok || FIX_FIELDS;
    }
    if (s === 2) {
      const e: Record<string, string> = {};
      if (!enrollment.academicYearId) e.academicYearId = "is required";
      if (!enrollment.classId) e.classId = "is required";
      if (!enrollment.sectionId) e.sectionId = "is required";
      setEnrollmentErrors(e);
      return !Object.keys(e).length || FIX_FIELDS;
    }
    return true;
  };

  const next = () => {
    const checked = validateStep(step);
    if (checked === true) go(step + 1);
    else setMessage(checked);
  };

  const submit = () => {
    for (let s = 0; s < REVIEW_STEP; s++) {
      const checked = validateStep(s);
      if (checked !== true) {
        setStep(s);
        setMessage(checked);
        return;
      }
    }
    send();
  };

  /* capacityOverrideReason: an administrator admits into a full section (asked on a 409) */
  const send = (capacityOverrideReason?: string) =>
    admit.mutate(
      {
        user: personPayload(person.values),
        profile: Object.fromEntries(Object.entries(profile.values).filter(([, v]) => v.trim() !== "")),
        parents: cardsPayload(cards),
        ...(!cards.length && noGuardian.on && { noGuardianReason: noGuardian.reason.trim() }),
        enrollment: {
          academicYearId: enrollment.academicYearId,
          sectionId: enrollment.sectionId,
          admissionType: enrollment.admissionType as (typeof ADMISSION_TYPES)[number],
          ...(capacityOverrideReason && { capacityOverrideReason })
        },
        ...(admissionConsentsPayload(consents).length ? { consents: admissionConsentsPayload(consents) } : {})
      },
      {
        onSuccess: res => {
          toast.success(res.message);
          setResult(res.data);
        },
        onError: async err => {
          const reason = await capacity.ask(err);
          if (reason) return send(reason);
          /* Emails already loaded here (pickers) help tell whose email a 409 is about */
          const cached = <T,>(key: string) => queryClient.getQueryData<{ rows: T[] }>([key, "all"])?.rows ?? [];
          const r = routeAdmissionError(err, {
            studentEmail: person.values.email,
            cards,
            knownStudentEmails: new Set(
              cached<Student>(STUDENTS_PATH).flatMap(s => (s.user.email ? [s.user.email.toLowerCase()] : []))
            ),
            knownParentEmails: new Set(
              cached<Parent>("/users/parents").flatMap(p => (p.user.email ? [p.user.email.toLowerCase()] : []))
            )
          });
          person.setErrors(r.person);
          profile.setErrors(r.profile);
          setEnrollmentErrors(r.enrollment);
          setCards(cs =>
            cs.map((c, i) =>
              r.cards[i] ? { ...c, errors: { ...c.errors, ...r.cards[i].errors }, error: r.cards[i].error } : c
            )
          );
          setStep(r.step);
          setMessage(r.message);
        }
      }
    );

  if (result) return <AdmissionSuccess result={result} onAnother={onAnother} />;

  return (
    <div className="stack">
      <Stepper steps={STEPS} current={step} onStepClick={go} />
      {capacity.dialog}

      {step === 0 && (
        <>
          <Card title="Student details">
            <PersonFields
              form={person}
              contact="none"
              emailHint="Optional: without one, the student signs in with a slip or not at all"
            />
          </Card>
          <Card title="Admission">
            <StudentProfileFields form={profile} />
          </Card>
        </>
      )}
      {step === 1 && (
        <ParentsStep
          cards={cards}
          onChange={setCards}
          noGuardian={noGuardian}
          onNoGuardian={value => {
            setNoGuardian(value);
            setMessage(null);
          }}
        />
      )}
      {step === 2 && (
        <Card title="Enrollment">
          <EnrollmentStep
            years={years}
            values={enrollment}
            errors={enrollmentErrors}
            onChange={change => {
              setEnrollment(v => ({ ...v, ...change }));
              setEnrollmentErrors({});
            }}
          />
        </Card>
      )}
      {step === 3 && (
        <ConsentsStep
          values={consents}
          parents={cards.map(cardName)}
          onChange={value => {
            setConsents(value);
            setMessage(null);
          }}
        />
      )}
      {step === REVIEW_STEP && (
        <ReviewStep
          person={person.values}
          profile={profile.values}
          cards={cards}
          noGuardianReason={noGuardian.on ? noGuardian.reason.trim() : ""}
          enrollment={enrollment}
          years={years}
          onEdit={go}
        />
      )}

      {/* The form-level message sits in the actions bar (fixed height), never above the step */}
      <FormActions error={message}>
        {step > 0 ? (
          <Button icon={<ChevronLeft />} onClick={() => go(step - 1)} disabled={admit.isPending}>
            Back
          </Button>
        ) : (
          <ButtonLink to="/users/students">Cancel</ButtonLink>
        )}
        {step < REVIEW_STEP ? (
          <Button variant="primary" onClick={next} style={{ minWidth: 132 }}>
            Next <ChevronRight size={16} />
          </Button>
        ) : (
          <Button variant="primary" loading={admit.isPending} onClick={submit} style={{ minWidth: 132 }}>
            Admit student
          </Button>
        )}
      </FormActions>
    </div>
  );
}
