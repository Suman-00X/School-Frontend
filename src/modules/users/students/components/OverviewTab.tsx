import type { Account } from "@/common/api";
import { SignInMethodsCard } from "@/modules/auth";
import { isApiError, segment } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import { Card, DescriptionList, Skeleton, StatusBadge } from "@/common/ui";
import { enumLabel, formatDate, formatDateTime } from "@/common/utils/format";
import { religionLabel, socialCategoryLabel, studentLoginLabel, type Student } from "../api/students";
import { passwordSetText } from "@/modules/users/shared";
import { useReportCards } from "../api/records";

export function OverviewTab({ student: s }: { student: Student }) {
  const { can } = useAuth();
  const account = useApiGet<Account>(can("users.accounts.read") ? `/users/${segment(s.userId)}` : null);
  /* No per-student enrollment endpoint (gap); the report-card read carries the section and roll number */
  const cards = useReportCards(s.id, can("academics.reportCards.read"));
  const a = account.data;
  const placement = cards.data?.student;
  /* Category, religion, blood group, national ids and notes: the office and management only
     (users.students.readSensitive); the server leaves them out for everyone else */
  const sensitive = can("users.students.readSensitive");

  return (
    <div className="grid-2">
      <Card title="Profile">
        <DescriptionList
          items={[
            { label: "Admission number", value: s.admissionNumber },
            { label: "Admission date", value: formatDate(s.admissionDate) },
            { label: "Own sign-in", value: studentLoginLabel(s.studentLogin) },
            ...(sensitive
              ? [
                  { label: "Blood group", value: s.bloodGroup },
                  { label: "Category", value: socialCategoryLabel(s.category) },
                  { label: "Religion", value: religionLabel(s.religion) },
                  { label: "Mother tongue", value: s.motherTongue },
                  { label: "PEN (UDISE+)", value: s.pen && <span className="mono">{s.pen}</span> },
                  { label: "APAAR id", value: s.apaarId && <span className="mono">{s.apaarId}</span> },
                  { label: "APAAR consent", value: s.apaarConsentOn ? formatDate(s.apaarConsentOn) : null },
                  { label: "Notes", value: s.description, wide: true },
                  {
                    label: "No parent or guardian on record",
                    value: s.noGuardianReason,
                    wide: true,
                    hidden: !s.noGuardianReason
                  }
                ]
              : [])
          ]}
        />
      </Card>
      <Card title="Enrollment" subtitle="This academic year">
        {cards.isLoading || placement ? (
          /* The skeleton is the same list, so the card keeps its size when the data arrives */
          <DescriptionList
            items={[
              { label: "Section", value: placement ? placement.section.name : <Skeleton width="60%" /> },
              {
                label: "Roll number",
                value: placement ? <span className="mono">{placement.rollNumber}</span> : <Skeleton width="40%" />
              }
            ]}
          />
        ) : (
          <div className="small muted">
            {isApiError(cards.error) && cards.error.status === 404
              ? "Not enrolled in this academic year."
              : "The current class and section can't be shown here yet: the API has no enrollment read per student."}
          </div>
        )}
      </Card>
      {can("users.accounts.read") && (
        <Card title="Account" className="span-2">
          {account.isLoading || a ? (
            <DescriptionList
              columns={3}
              items={[
                { label: "Status", value: a ? <StatusBadge status={a.status} /> : <Skeleton width="50%" /> },
                { label: "Gender", value: a ? enumLabel(a.gender) : <Skeleton width="50%" /> },
                { label: "Date of birth", value: a ? formatDate(a.dob) : <Skeleton width="50%" /> },
                {
                  label: "Last sign-in",
                  value: a ? a.lastLoginAt ? formatDateTime(a.lastLoginAt) : "Never" : <Skeleton width="60%" />
                },
                {
                  label: "Password set",
                  value: a ? (
                    passwordSetText(a, "Not yet (send an invitation or print a slip)", formatDateTime)
                  ) : (
                    <Skeleton width="60%" />
                  )
                },
                { label: "Address", value: a ? a.address : <Skeleton width="70%" /> }
              ]}
            />
          ) : (
            <div className="small muted">Account details aren't available.</div>
          )}
        </Card>
      )}
      {/* AUD-013: which ways work, and why the student's own sign-in is off (class, setting, consent) */}
      {can("auth.credentials.invite") && <SignInMethodsCard userId={s.userId} />}
    </div>
  );
}
