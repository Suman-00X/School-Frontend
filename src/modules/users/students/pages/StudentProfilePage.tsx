import { useState } from "react";
import { useParams } from "react-router-dom";
import { Mail, MoreHorizontal, Pencil, Phone, UserCog } from "lucide-react";
import { useAuth } from "@/common/auth";
import { DrillHeader } from "@/common/layout/ShellHeader";
import {
  Badge,
  Button,
  ButtonLink,
  ErrorState,
  Menu,
  Page,
  SkeletonBlock,
  useTabParam,
  type TabItem
} from "@/common/ui";
import { fullName } from "@/common/utils/format";
import { InviteButton, SlipsButton } from "@/modules/auth";
import { StudentBehaviourTab } from "@/modules/academics";
import { StudentAccountLink } from "@/modules/finance";
import { EraseButton, StudentConsentsTab } from "@/modules/privacy";
import { DrillName, RecordHeader } from "@/modules/users/shared";
import { useStudent, useStudentParents, type Student } from "../api/students";
import { useFileLink, useStudentFiles } from "../api/records";
import { EditStudentDrawer } from "../components/EditStudentDrawer";
import { OverviewTab } from "../components/OverviewTab";
import { ParentsTab } from "../components/ParentsTab";
import { DocumentsTab } from "../components/DocumentsTab";
import { FeesTab } from "../components/FeesTab";
import { AttendanceTab } from "../components/AttendanceTab";
import { ResultsTab } from "../components/ResultsTab";

/* PE-02: drill-in header (name + one tab per permission), a header card with the key facts and
   actions, then the open tab. Tabs depend on permissions only, so they are all there at once;
   a tab whose read is refused says so in place. */
export default function StudentProfilePage() {
  const { studentId = "" } = useParams();
  const { can } = useAuth();
  const student = useStudent(studentId);

  const tabs: TabItem[] = [
    { id: "overview", label: "Overview" },
    { id: "parents", label: "Parents", hidden: !can("users.students.readParents") },
    { id: "documents", label: "Documents", hidden: !can("files.documents.readStudent") },
    { id: "fees", label: "Fees", hidden: !can("finance.invoices.read") },
    { id: "attendance", label: "Attendance", hidden: !can("academics.attendance.read") },
    { id: "results", label: "Results", hidden: !can("academics.reportCards.read") },
    { id: "behaviour", label: "Behaviour", hidden: !can("academics.behaviourRemarks.read") },
    { id: "consents", label: "Consents", hidden: !can("privacy.consents.read") }
  ];
  const [tab, setTab] = useTabParam(tabs);

  const s = student.data;
  const header = (
    <DrillHeader
      back="/users/students"
      backLabel="Back to students"
      title={<DrillName name={s ? fullName(s.user) : ""} />}
      tabs={tabs}
      value={tab}
      onChange={setTab}
    />
  );

  if (student.error || (!student.isLoading && !s))
    return (
      <Page>
        {header}
        <ErrorState error={student.error} onRetry={() => void student.refetch()} />
      </Page>
    );

  return (
    <Page>
      {header}
      <ProfileHeader student={s} />
      {!s ? (
        <SkeletonBlock lines={8} />
      ) : (
        <>
          {tab === "overview" && <OverviewTab student={s} />}
          {tab === "parents" && <ParentsTab student={s} />}
          {tab === "documents" && <DocumentsTab student={s} />}
          {tab === "fees" && <FeesTab studentId={s.id} />}
          {tab === "attendance" && <AttendanceTab studentId={s.id} />}
          {tab === "results" && <ResultsTab studentId={s.id} />}
          {tab === "behaviour" && <StudentBehaviourTab studentId={s.id} studentName={fullName(s.user)} />}
          {tab === "consents" && <ConsentsTab studentId={s.id} />}
        </>
      )}
    </Page>
  );
}

function ProfileHeader({ student: s }: { student: Student | undefined }) {
  const { can } = useAuth();
  /* From the route, so the fee account button is there before the student loads */
  const { studentId = "" } = useParams();
  const [editing, setEditing] = useState(false);
  /* Photo: the newest PHOTO file (the list is newest first). It fills the avatar's fixed circle. */
  const files = useStudentFiles(s?.id ?? "", !!s && can("files.documents.readStudent"));
  const photo = files.data?.find(f => f.category === "PHOTO");
  const photoLink = useFileLink(photo?.id);
  const name = s ? fullName(s.user) : "";
  /* The menu's items, each shown with its own permission */
  const more =
    can("finance.invoices.read") ||
    can("auth.credentials.invite") ||
    can("auth.slips.issue") ||
    can("privacy.erasures.erase");

  return (
    <>
      <RecordHeader
        loading={!s}
        name={name}
        photo={photoLink.data?.url}
        facts={
          s && (
            <>
              <Badge tone="primary">
                <span className="mono">{s.studentCode}</span>
              </Badge>
              <Badge>Admission no. {s.admissionNumber}</Badge>
            </>
          )
        }
        contact={
          /* The email and phone come only with users.students.readContact */
          s &&
          (s.user.email || s.user.phone) && (
            <>
              {s.user.email && (
                <span className="row" style={{ gap: 4 }}>
                  <Mail size={14} /> {s.user.email}
                </span>
              )}
              {s.user.phone && (
                <span className="row" style={{ gap: 4 }}>
                  <Phone size={14} /> {s.user.phone}
                </span>
              )}
            </>
          )
        }
        actions={
          <>
            {can("users.accounts.update") && (
              <ButtonLink to={s ? `/users/${s.userId}` : "#"} icon={<UserCog />} aria-disabled={!s || undefined}>
                Edit account
              </ButtonLink>
            )}
            {/* U3: the less common actions in one menu; erasing the data last, set apart. Kept
                mounted, so an item's dialog (the slip sheet, the erase confirm) outlives the menu. */}
            {more && (
              <Menu
                keepMounted
                trigger={(toggle, open) => (
                  <Button
                    icon={<MoreHorizontal />}
                    onClick={toggle}
                    aria-label="More actions"
                    aria-haspopup="menu"
                    aria-expanded={open}
                    title="More actions"
                  />
                )}
              >
                {close => (
                  <div role="none" onClick={close}>
                    {/* FI-11: the student's invoices, payments and balance (shown with finance.invoices.read) */}
                    <StudentAccountLink menuItem studentId={studentId} />
                    <InviteButton menuItem userIds={s ? [s.userId] : []} names={s ? { [s.userId]: name } : {}} />
                    <SlipsButton menuItem userIds={s ? [s.userId] : []} label="Print slip" />
                    {/* AUD-016: not "deactivate" (sign-in) or "left" (enrolment): erases the data */}
                    <EraseButton
                      menuItem
                      subjectType="STUDENT"
                      subjectId={s?.id ?? ""}
                      name={name}
                      backTo="/users/students"
                    />
                  </div>
                )}
              </Menu>
            )}
            {can("users.students.update") && (
              <Button variant="primary" icon={<Pencil />} disabled={!s} onClick={() => setEditing(true)}>
                Edit
              </Button>
            )}
          </>
        }
      />
      {editing && s && <EditStudentDrawer student={s} onClose={() => setEditing(false)} />}
    </>
  );
}

/* The student's consents, with the linked parents to say who decided */
function ConsentsTab({ studentId }: { studentId: string }) {
  const { can } = useAuth();
  const links = useStudentParents(studentId, can("users.students.readParents"));
  const parents = (links.rows ?? []).map(l => ({
    id: l.parentId,
    name: fullName(l.parent.user),
    relation: l.relation
  }));
  return <StudentConsentsTab studentId={studentId} parents={parents} />;
}
