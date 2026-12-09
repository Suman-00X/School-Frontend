import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import { LowAttendanceHighlight, MyDutiesCard, SubstitutionHighlight, TeacherToday } from "@/modules/academics";
import { LatestNotices } from "@/modules/communication";
import { AttendanceWarning, FamilyHome } from "@/modules/portal";
import { Page, PageHeader } from "@/common/ui";
import { todayIso, formatDayParts } from "@/common/utils/format";
import { OVERVIEW_PATH, type Overview } from "../api/overview";
import { GetStartedCard } from "../components/GetStartedCard";
import { OverviewKpis } from "../components/OverviewKpis";
import { QuickLinks } from "../components/QuickLinks";
import { WorkFigures } from "../components/WorkFigures";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

/* The Get started card shows a step for each of these */
const SETUP_PERMISSIONS = [
  "administration.settings.update",
  "academics.academicYears.create",
  "academics.classes.create",
  "academics.sections.create",
  "users.teachers.create",
  "users.staff.create",
  "users.students.admit",
  "academics.subjects.create",
  "academics.gradeScales.manage",
  "finance.feeStructures.manage"
];

const longDate = (iso: string) => formatDayParts(iso, { weekday: "long", month: "long", year: true });

/* SH-05 · Home, by what the person does (UX-010): families get a card per child (attendance
   today, fees with Pay, homework, diary), teachers their day (classes, registers to take,
   homework to review, leave to decide), module owners today's figures; school leaders the
   overview KPIs and the setup checklist; everyone the latest notices and their quick links. */
export default function HomePage() {
  const { me, session, can, canAny } = useAuth();
  const showOverview = can("reports.dashboards.overview");
  /* Same query as the KPI row: the school's today, in its time zone, when we have it */
  const overview = useApiGet<Overview>(OVERVIEW_PATH, undefined, { enabled: showOverview });
  const firstName = me?.account.firstName ?? session?.user.firstName;

  return (
    <Page>
      <PageHeader
        title={firstName ? `${greeting()}, ${firstName}` : greeting()}
        documentTitle="Home"
        subtitle={longDate(overview.data?.today ?? todayIso())}
      />
      <div className="stack">
        {/* Absent teachers' periods still to plan today (ADMIN, PRINCIPAL); gone once all are planned */}
        <SubstitutionHighlight />
        {/* Attendance for the year below the school's threshold: teachers' students, a family's children */}
        <LowAttendanceHighlight />
        <AttendanceWarning />
        <FamilyHome />
        <TeacherToday />
        {showOverview && <OverviewKpis />}
        <WorkFigures />
        <MyDutiesCard />
        {canAny(...SETUP_PERMISSIONS) && <GetStartedCard />}
        <div className="home-pair">
          <LatestNotices />
          <QuickLinks />
        </div>
      </div>
    </Page>
  );
}
