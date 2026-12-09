import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, ChevronRight, Circle } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useApiGet } from "@/common/hooks";
import { Button, Card } from "@/common/ui";
import { plural } from "@/common/utils/format";
import { useHomeCounts, type HomeCountKey } from "../api/counts";
import "./home.css";

type Status = "done" | "warn" | "todo" | "loading";
type Step = { key: string; title: string; to: string; show: boolean; status: Status; note: ReactNode };

/* Hidden for good on this device once the person says so (AUD-163), per school and person */
const hiddenKey = (schoolId: string, userId: string) => `school.getStarted.hidden.${schoolId}.${userId}`;
const readHidden = (key: string) => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

type SchoolSettings = { address: string | null; contactEmail: string | null; contactPhone: string | null };

/* The setup steps of a new school, each shown with its permission: settings, the year,
   classes, subjects, grading, fees, people and the first admission. Every step completes
   from the school's own records (AUD-163), and the card can be hidden, at any time or once
   everything is done. Which steps show depends on permissions only, never on the counts, so
   the card keeps its height. */
export function GetStartedCard() {
  const { can, canAny, moduleOn, session } = useAuth();
  const key = hiddenKey(session?.school.id ?? "", session?.user.id ?? "");
  const [hidden, setHidden] = useState(() => readHidden(key));
  const hide = () => {
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* storage blocked: hidden for this page only */
    }
    setHidden(true);
  };
  const { years, current, selected, canSwitch, isLoading: yearsLoading } = useAcademicYear();
  const yearName = selected?.yearName ?? "this year";

  /* Every count in one read (AUD-155); one the person may not see is not in it (null here) */
  const counts = useHomeCounts();
  const useTotal = (key: HomeCountKey, enabled: boolean) => ({
    total: enabled && !counts.error ? (counts.data?.counts[key] ?? null) : null,
    loading: enabled && counts.isLoading
  });
  const classes = useTotal("classes", can("academics.classes.read"));
  const sections = useTotal("sections", can("academics.sections.read") && !!current);
  const students = useTotal("students", can("users.students.read"));
  const teachers = useTotal("teachers", can("users.teachers.read"));
  const staff = useTotal("staff", can("users.staff.read"));
  const subjects = useTotal("subjects", can("academics.subjects.read"));
  const scales = useTotal("gradeScales", can("academics.gradeScales.read"));
  const fees = useTotal("feeStructures", moduleOn("finance") && can("finance.feeStructures.read") && !!current);
  const settings = useApiGet<SchoolSettings>("/administration/settings", undefined, {
    enabled: can("administration.settings.read")
  });

  const count = (
    t: { total: number | null; loading: boolean },
    one: string,
    many?: string
  ): Pick<Step, "status" | "note"> | null =>
    t.loading
      ? { status: "loading", note: null }
      : t.total === null
        ? null
        : t.total > 0
          ? { status: "done", note: plural(t.total, one, many) }
          : null;

  const yearStep = (): Pick<Step, "status" | "note"> => {
    if (!canSwitch) return { status: "todo", note: "Dates and weekly off days" };
    if (yearsLoading) return { status: "loading", note: null };
    if (years.length === 0) return { status: "warn", note: "No academic year yet. Create one first." };
    if (!current) return { status: "warn", note: "No year is marked current." };
    return { status: "done", note: `Current year: ${current.yearName}` };
  };

  const classStep = (): Pick<Step, "status" | "note"> => {
    if (classes.loading || sections.loading) return { status: "loading", note: null };
    if (classes.total === 0) return { status: "warn", note: "No classes yet." };
    if (classes.total === null) return { status: "todo", note: "Grade levels and their sections" };
    if (sections.total === 0)
      return { status: "warn", note: `${plural(classes.total, "class", "classes")}, but no sections in ${yearName}.` };
    if (sections.total === null) return { status: "done", note: plural(classes.total, "class", "classes") };
    return {
      status: "done",
      note: `${plural(classes.total, "class", "classes")}, ${plural(sections.total, "section")} in ${yearName}`
    };
  };

  /* Done once the school can be reached: an address and an email or phone number */
  const settingsStep = (): Pick<Step, "status" | "note"> => {
    if (settings.isLoading) return { status: "loading", note: null };
    const s = settings.data;
    if (s?.address && (s.contactEmail || s.contactPhone))
      return { status: "done", note: "Address and contact details are set" };
    return { status: "todo", note: "Name, logo, address, contact details and time zone" };
  };

  const notReadyToAdmit = years.length === 0 || !current || classes.total === 0 || sections.total === 0;

  const all: Step[] = [
    {
      key: "settings",
      title: "School settings",
      to: "/administration/settings",
      show: can("administration.settings.update"),
      ...settingsStep()
    },
    {
      key: "years",
      title: "Academic years",
      to: "/academics/academic-years",
      show: can("academics.academicYears.create"),
      ...yearStep()
    },
    {
      key: "classes",
      title: "Classes & sections",
      to: "/academics/classes",
      show: canAny("academics.classes.create", "academics.sections.create"),
      ...classStep()
    },
    {
      key: "subjects",
      title: "Subjects",
      to: "/academics/subjects",
      show: can("academics.subjects.create"),
      ...(count(subjects, "subject") ?? { status: "todo", note: "The subjects taught, for timetables and marks" })
    },
    {
      key: "grading",
      title: "Grading",
      to: "/academics/grading",
      show: can("academics.gradeScales.manage"),
      ...(count(scales, "grade scale") ?? { status: "todo", note: "How marks become grades on report cards" })
    },
    {
      key: "fees",
      title: "Fee structures",
      to: "/finance/fee-structures",
      show: moduleOn("finance") && can("finance.feeStructures.manage"),
      ...(count(fees, "fee structure") ?? { status: "todo", note: `What each class pays in ${yearName}` })
    },
    {
      key: "teachers",
      title: "Teachers",
      to: "/users/teachers",
      show: can("users.teachers.create"),
      ...(count(teachers, "teacher") ?? { status: "todo", note: "Add teachers so they can be class teachers" })
    },
    {
      key: "staff",
      title: "Staff",
      to: "/users/staff",
      show: can("users.staff.create"),
      ...(count(staff, "staff member", "staff members") ?? { status: "todo", note: "Office and support staff" })
    },
    {
      key: "admit",
      title: "Admit a student",
      to: "/users/students/new",
      show: can("users.students.admit"),
      ...(count(students, "student") ??
        (notReadyToAdmit
          ? { status: "todo", note: "Needs a current academic year, a class and a section first" }
          : { status: "todo", note: "Admit one student, or import a list" }))
    }
  ];
  const steps = all.filter(s => s.show);

  if (steps.length === 0 || hidden) return null;
  const done = steps.filter(s => s.status === "done").length;
  const finished = done === steps.length;

  return (
    <Card
      title="Get started"
      subtitle={finished ? "All done: the school is set up" : `${done} of ${steps.length} done`}
      actions={
        <Button size="sm" variant={finished ? "primary" : "ghost"} onClick={hide}>
          {finished ? "Finish" : "Hide"}
        </Button>
      }
    >
      <ul className="setup-list">
        {steps.map(s => (
          <li key={s.key} className={`setup-item ${s.status}`}>
            {s.status === "done" ? <CheckCircle2 /> : s.status === "warn" ? <AlertTriangle /> : <Circle />}
            <div className="setup-text">
              <Link to={s.to} className="setup-title">
                {s.title}
              </Link>
              {/* One line in every state (the count arriving never makes the card taller) */}
              <div className="small muted setup-note" title={typeof s.note === "string" ? s.note : undefined}>
                {s.status === "loading" ? <span className="skeleton home-bar" style={{ width: "40%" }} /> : s.note}
              </div>
            </div>
            <Link to={s.to} className="btn btn-ghost btn-sm btn-icon" aria-label={`Open ${s.title}`}>
              <ChevronRight />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
