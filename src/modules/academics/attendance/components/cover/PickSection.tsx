import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import { Alert, Button, Card, EmptyState, ErrorState, SkeletonBlock } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { MY_TIMETABLE_PATH, type TeacherTimetable } from "../../../timetable/api/timetable";
import { MODE_TEXT, type CoverSections } from "../../api/attendance";

/* Step 1: my sections taking attendance by period today, and a teacher's own classes today */
export function PickSection({ onPick }: { onPick: (sectionId: string, period?: number) => void }) {
  const { can } = useAuth();
  const cover = useApiGet<CoverSections>("/academics/attendance/cover");
  const mine = useApiGet<TeacherTimetable>(can("portal.learning.teaching") ? MY_TIMETABLE_PATH : null);
  const c = cover.data;
  if (cover.error)
    return (
      <Card>
        <ErrorState error={cover.error} onRetry={() => void cover.refetch()} />
      </Card>
    );
  if (!c)
    return (
      <Card>
        <SkeletonBlock lines={4} />
      </Card>
    );
  if (c.mode !== "PERIOD_WISE")
    return (
      <Card>
        <EmptyState
          icon={<Users />}
          title={`Today attendance is taken ${MODE_TEXT[c.mode]}`}
          message="There are no period registers to cover: the class teacher, the deputy or an administrator takes the register."
          actions={
            <Link className="btn" to="/academics/attendance">
              Open the register
            </Link>
          }
        />
      </Card>
    );

  const weekday = new Date(c.date + "T00:00:00").getDay() || 7;
  const today = mine.data?.days.find(d => d.weekday === weekday)?.slots ?? [];
  return (
    <div className="stack">
      {!c.workingDay && (
        <Alert tone="warning" title="The school is closed today">
          No registers can be taken on a closed day.
        </Alert>
      )}
      {mine.data && (
        <Card
          title="My classes today"
          subtitle={today.length ? `${today.length} on the timetable` : "Nothing on your timetable today"}
        >
          {today.length > 0 && (
            <div className="row" style={{ flexWrap: "wrap" }}>
              {today.map(s => (
                <Button
                  key={s.id}
                  size="sm"
                  onClick={() => s.section && onPick(s.section.id, s.period.periodNumber)}
                  disabled={!s.section}
                >
                  {s.period.name} · {s.section?.name} · {s.subject?.subjectName}
                </Button>
              ))}
            </div>
          )}
        </Card>
      )}
      <Card title="Sections" subtitle={`${formatDate(c.date)} · attendance by period`}>
        {c.sections.length === 0 ? (
          <EmptyState
            icon={<Users />}
            title="No sections to cover"
            message="You can cover periods only in sections you teach in."
          />
        ) : (
          <div className="cover-grid">
            {c.sections.map(s => (
              <button key={s.id} type="button" className="cover-section" onClick={() => onPick(s.id)}>
                <div className="cover-card-title">{s.label}</div>
                <div className="small muted">{s.className}</div>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
