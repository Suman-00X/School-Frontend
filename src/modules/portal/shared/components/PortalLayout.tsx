import { useEffect, useState } from "react";
import { Outlet, useOutletContext, useParams } from "react-router-dom";
import { Users } from "lucide-react";
import { useAuth } from "@/common/auth";
import { SideNav } from "@/common/layout/SideNav";
import { Badge, EmptyState, ErrorState, Page, Select, SkeletonBlock } from "@/common/ui";
import { studentPath, useMyStudents, type PortalStudent, type PortalYear } from "../api/students";
import { useRememberedStudent } from "../hooks/useRememberedStudent";
import { ChildSwitcher } from "./ChildSwitcher";
import { NotLinked } from "./PortalError";
import "../portal.css";

export type PortalContext = {
  student: PortalStudent;
  students: PortalStudent[];
  /* The year the child's pages show: the picked one, else the current one (null: the child is
     not enrolled this year) */
  year: PortalYear | null;
  /* Sent as X-Academic-Year-Id for a picked year; undefined for the current one */
  academicYearId: string | undefined;
  /* Another year than the current one: nothing can be changed */
  readOnly: boolean;
};

/* The selected child, for pages inside the layout */
export const usePortalStudent = () => useOutletContext<PortalContext>();

/* The year picked per child, kept while the app is open (record pages such as a homework open
   outside the layout, and coming back keeps the year); a reload shows the current year again */
const pickedYearByStudent = new Map<string, string>();

/* My school › Student: the child switcher and the side list of the child's pages (PO-01…PO-16).
   The child is in the URL (/me/students/:studentId/…), so reloads and shared links keep it. */
export function PortalLayout() {
  const { studentId = "" } = useParams();
  const { can, canAny } = useAuth();
  const students = useMyStudents();
  const { remember } = useRememberedStudent();
  const student = students.data?.find(s => s.id === studentId);
  const [, setPicked] = useState("");
  const pickedId = pickedYearByStudent.get(studentId);
  const years = student?.years ?? [];
  const year = years.find(y => y.academicYearId === pickedId) ?? years.find(y => y.isCurrent) ?? null;
  const readOnly = !!year && !year.isCurrent;

  useEffect(() => {
    if (student) remember(student.id);
  }, [student, remember]);

  const base = studentPath(studentId);
  const groups = [
    {
      items: [
        { label: "Overview", to: base, end: true },
        { label: "Timetable", to: `${base}/timetable` },
        { label: "Attendance", to: `${base}/attendance` },
        { label: "Leave", to: `${base}/leave`, hidden: !can("portal.leaveRequests.read") },
        { label: "Homework", to: `${base}/homework`, hidden: !can("portal.homework.read") },
        { label: "Diary", to: `${base}/diary`, hidden: !can("portal.diary.read") },
        { label: "Results", to: `${base}/results` },
        { label: "Behaviour", to: `${base}/behaviour`, hidden: !can("portal.behaviour.read") },
        { label: "Admit cards", to: `${base}/admit-cards` },
        { label: "Certificates", to: `${base}/certificates`, hidden: !can("portal.certificates.read") },
        { label: "Fees", to: `${base}/fees`, hidden: !can("portal.fees.read") },
        { label: "Transport & hostel", to: `${base}/transport-hostel`, hidden: !canAny("transport.myTransport.read", "hostel.myHostel.read") },
        { label: "Helpdesk", to: `${base}/helpdesk`, hidden: !can("portal.helpdesk.raise") },
        { label: "Privacy", to: `${base}/privacy`, hidden: !can("portal.privacy.readConsents") }
      ]
    }
  ];

  let content;
  if (students.error) content = <ErrorState error={students.error} onRetry={() => void students.refetch()} />;
  else if (!students.data) content = <SkeletonBlock lines={8} />;
  else if (students.data.length === 0) content = <NoStudents />;
  else if (!student) content = <NotLinked />;
  else
    content = (
      <Outlet
        context={{ student, students: students.data, year, academicYearId: readOnly ? year?.academicYearId : undefined, readOnly } satisfies PortalContext}
      />
    );

  return (
    <Page>
      <div className="sidenav-layout">
        <div className="portal-side">
          <ChildSwitcher students={students.data} studentId={studentId} loading={students.isLoading} />
          {student && (
            <YearPicker
              years={years}
              value={year?.academicYearId ?? ""}
              onChange={id => {
                pickedYearByStudent.set(studentId, id);
                setPicked(id);
              }}
            />
          )}
          {student && <SideNav groups={groups} />}
        </div>
        <div className="sidenav-content">{content}</div>
      </div>
    </Page>
  );
}

/* The years the child was enrolled in (GET /me/students), newest first. Earlier years are read-only.
   Shown once there is a year other than the current one (also for a child not enrolled this year). */
function YearPicker({ years, value, onChange }: { years: PortalYear[]; value: string; onChange: (academicYearId: string) => void }) {
  if (!years.some(y => !y.isCurrent)) return null;
  const picked = years.find(y => y.academicYearId === value);
  return (
    <div className="portal-year">
      <Select
        className="select-sm"
        aria-label="Academic year"
        value={value}
        placeholder="Choose a year"
        required
        options={years.map(y => ({
          value: y.academicYearId,
          label: y.yearName + (y.isCurrent ? " (current)" : ""),
          description: [y.section, y.rollNumber && `roll ${y.rollNumber}`, y.status === "LEFT" && "left"].filter(Boolean).join(" · ")
        }))}
        onChange={e => onChange(e.target.value)}
      />
      {/* Always rendered so switching years never moves the side list */}
      <span className="portal-year-flag" aria-live="polite">
        {picked && !picked.isCurrent && <Badge tone="warning">Read-only</Badge>}
      </span>
    </div>
  );
}

export function NoStudents() {
  return (
    <EmptyState
      icon={<Users />}
      title="No children are linked to your account yet"
      message="Please contact the school office."
    />
  );
}
