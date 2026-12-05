import { CalendarX2, School, UserX } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { ButtonLink, EmptyState, ErrorState } from "@/common/ui";
import { studentFullName, studentPath, useMyStudents } from "../api/students";

/* What a child page shows when its call fails. The portal's 404s mean different things:
   "Student not found" (not your child), or no enrollment this year; a 422 usually means the
   school has no current year yet. Nothing is retried automatically. */
export function PortalError({ error, onRetry, notEnrolled = "Not enrolled this year" }: { error: unknown; onRetry?: () => void; notEnrolled?: string }) {
  if (isApiError(error)) {
    if (error.status === 404 && /^student not found/i.test(error.message)) return <NotLinked />;
    if (error.status === 404 && /enrollment/i.test(error.message))
      return <EmptyState icon={<School />} title={notEnrolled} message="This page fills in once the school enrolls the student in a section." />;
    if (error.status === 422 && /academic year/i.test(error.message))
      return <EmptyState icon={<CalendarX2 />} title="The school has not set up this year yet" message="Please check again later." />;
  }
  return <ErrorState error={error} onRetry={onRetry} />;
}

/* A link to someone else's record (an old bookmark, a shared link): says so in the person's own
   terms (a student has only their own pages) and offers a link to each of theirs */
export function NotLinked() {
  const { me } = useAuth();
  const students = useMyStudents();
  const self = me?.role === "STUDENT";
  const own = students.data ?? [];
  return (
    <EmptyState
      icon={<UserX />}
      title={self ? "This page belongs to another student" : "This student is not linked to your account"}
      message={
        self
          ? "Open your own pages instead, or contact the school office if something looks wrong."
          : own.length > 1
            ? "Pick one of your children, or contact the school office if someone is missing."
            : "Open your child's pages instead, or contact the school office if someone is missing."
      }
      actions={
        own.length ? (
          <div className="row" style={{ justifyContent: "center" }}>
            {own.map(s => (
              <ButtonLink key={s.id} variant={own.length === 1 ? "primary" : "default"} to={studentPath(s.id)}>
                {self ? "Go to my pages" : `Open ${studentFullName(s)}`}
              </ButtonLink>
            ))}
          </div>
        ) : undefined
      }
    />
  );
}

/* A short line for a card that failed on its own (the rest of the page still works) */
export function cardErrorText(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 404 && /enrollment/i.test(error.message)) return "Not enrolled this year.";
    if (error.status === 422 && /academic year/i.test(error.message)) return "The school has not set up this year yet.";
    if (error.status === 403) return "You don't have access to this.";
    if (error.status < 500) return error.message;
  }
  return "Couldn't load this. Try again later.";
}
