import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiGet } from "@/common/hooks";
import { Badge, Button, Card, ErrorState, SkeletonBlock } from "@/common/ui";
import { formatDate, todayIso, hhmm } from "@/common/utils/format";
import { useMyTeaching } from "../../../shared/api/teaching";
import { useLockRules, type CoverSection } from "../../api/attendance";
import { MarkFreeDialog, RemoveFreeDialog } from "../FreePeriodDialogs";
import { RegisterEditor } from "../RegisterEditor";
import { segment } from "@/common/api";

/* Step 2: the section's periods today; step 3: one period's student list */
export function SectionPeriods({
  sectionId,
  period,
  onPeriod,
  onBack
}: {
  sectionId: string;
  period: number;
  onPeriod: (p: number) => void;
  onBack: () => void;
}) {
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const teaching = useMyTeaching();
  const lock = useLockRules();
  const q = useApiGet<CoverSection>(`/academics/attendance/cover/${segment(sectionId)}`);
  const [freeing, setFreeing] = useState<{ periodNumber: number; periodName: string; reason?: string } | null>(null);
  const [unfreeing, setUnfreeing] = useState<{ id: string; label: string; reason: string } | null>(null);
  const c = q.data;
  const canFree = can("academics.attendance.manageFreePeriods") && teaching.leads(sectionId) && !readOnly;

  if (q.error)
    return (
      <Card>
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        <div className="row" style={{ justifyContent: "center" }}>
          <Button variant="ghost" icon={<ArrowLeft />} onClick={onBack}>
            Pick another section
          </Button>
        </div>
      </Card>
    );
  if (!c)
    return (
      <Card>
        <SkeletonBlock lines={5} />
      </Card>
    );

  const open = c.periods.find(p => p.periodNumber === period);
  if (period && open)
    return (
      <div className="stack">
        <div>
          <Button size="sm" variant="ghost" icon={<ArrowLeft />} onClick={() => onPeriod(0)}>
            {c.section.label}: all periods
          </Button>
        </div>
        <RegisterEditor
          key={`${sectionId}|${period}`}
          sectionId={sectionId}
          date={c.date}
          kind="PERIOD"
          periodNumber={period}
          title={`${open.name} · ${c.section.label} · ${formatDate(c.date)}`}
          canRecord={can("academics.attendance.record") && !readOnly}
          subjects={c.subjects}
          defaultSubjectId={(open.subjectTaught ?? open.timetabled?.subject)?.id ?? null}
          onSaved={() => void q.refetch()}
        />
      </div>
    );

  return (
    <Card
      title={c.section.label}
      subtitle={`${formatDate(c.date)} · ${c.periods.filter(p => !p.taken && !p.free).length} of ${c.periods.length} not taken`}
      actions={
        <Button size="sm" variant="ghost" icon={<ArrowLeft />} onClick={onBack}>
          Sections
        </Button>
      }
    >
      <div className="cover-grid">
        {c.periods.map(p => (
          <div key={p.periodNumber} className="cover-card">
            <div className="cover-card-head">
              <div>
                <div className="cover-card-title">{p.name}</div>
                <div className="small muted">
                  {hhmm(p.startTime)}–{hhmm(p.endTime)}
                </div>
              </div>
              {p.free ? (
                <Badge>Free</Badge>
              ) : p.taken ? (
                <Badge tone={p.substitute ? "info" : "success"}>{p.substitute ? "Substitute" : "Taken"}</Badge>
              ) : (
                <Badge tone="warning">Not taken</Badge>
              )}
            </div>
            <div className="cover-card-body">
              {p.free ? (
                <>Free: {p.free.reason}</>
              ) : p.timetabled ? (
                <>
                  {(p.subjectTaught ?? p.timetabled.subject).subjectName}
                  {p.timetabled.teacher?.name ? ` · ${p.timetabled.teacher.name}` : ""}
                  {p.subjectTaught && p.subjectTaught.id !== p.timetabled.subject.id && (
                    <div className="small muted">Timetabled: {p.timetabled.subject.subjectName}</div>
                  )}
                </>
              ) : (
                <span className="muted">Nothing timetabled</span>
              )}
              {p.taken && p.takenByName && <div className="small muted">Taken by {p.takenByName}</div>}
            </div>
            <div className="cover-card-actions">
              {p.free ? (
                canFree && (
                  <Button
                    size="sm"
                    onClick={() => setUnfreeing({ id: p.free!.id, label: p.name, reason: p.free!.reason })}
                  >
                    Remove
                  </Button>
                )
              ) : (
                <>
                  <Button size="sm" variant={p.taken ? "default" : "primary"} onClick={() => onPeriod(p.periodNumber)}>
                    {p.taken ? "Open register" : "Take register"}
                  </Button>
                  {canFree && !p.taken && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setFreeing({ periodNumber: p.periodNumber, periodName: p.name })}
                    >
                      Mark free
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      {freeing && (
        <MarkFreeDialog
          key={freeing.periodNumber}
          target={{ sectionId, sectionLabel: c.section.label, date: c.date, ...freeing }}
          locked={lock.isLocked(c.date, todayIso())}
          onClose={() => {
            setFreeing(null);
            void q.refetch();
          }}
        />
      )}
      {unfreeing && (
        <RemoveFreeDialog
          key={unfreeing.id}
          target={{ ...unfreeing, sectionLabel: c.section.label, date: c.date }}
          locked={lock.isLocked(c.date, todayIso())}
          onClose={() => {
            setUnfreeing(null);
            void q.refetch();
          }}
        />
      )}
    </Card>
  );
}
