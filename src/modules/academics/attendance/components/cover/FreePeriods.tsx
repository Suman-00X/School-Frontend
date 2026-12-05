import { useState } from "react";
import { CalendarOff, Coffee } from "lucide-react";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiList, useListParams } from "@/common/hooks";
import { Button, Card, DataTable, EmptyState, Select, TextInput } from "@/common/ui";
import { formatDate, formatDateTime, todayIso } from "@/common/utils/format";
import { useMyTeaching } from "../../../shared/api/teaching";
import { useSectionOptions } from "../../../shared/hooks/useSectionOptions";
import { FREE_PERIODS_PATH, useLockRules, type FreePeriod } from "../../api/attendance";
import { RemoveFreeDialog } from "../FreePeriodDialogs";

/* Every free period, filtered by section and dates, with Remove */
export function FreePeriods() {
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const teaching = useMyTeaching();
  const lock = useLockRules();
  const sections = useSectionOptions();
  const { params, setParam, setPage } = useListParams({ sectionId: "", from: "", to: "" });
  const list = useApiList<FreePeriod>(FREE_PERIODS_PATH, params);
  const [removing, setRemoving] = useState<FreePeriod | null>(null);
  /* Past the edit window only the policy's override roles may change a date */
  const canFree = (f: FreePeriod) =>
    can("academics.attendance.manageFreePeriods") &&
    teaching.leads(f.section.id) &&
    !readOnly &&
    (!lock.isLocked(f.date, todayIso()) || lock.canOverride);
  const filtered = !!(params.sectionId || params.from || params.to);

  return (
    <Card flush>
      <div className="filter-bar">
        <Select
          label="Section"
          className="select-sm"
          value={params.sectionId}
          onChange={e => setParam("sectionId", e.target.value)}
          options={sections.options}
          placeholder="All sections"
        />
        <TextInput
          label="From"
          type="date"
          className="input-sm"
          value={params.from}
          max={params.to || undefined}
          onChange={e => setParam("from", e.target.value)}
        />
        <TextInput
          label="To"
          type="date"
          className="input-sm"
          value={params.to}
          min={params.from || undefined}
          onChange={e => setParam("to", e.target.value)}
        />
      </div>
      <DataTable
        rows={list.rows}
        rowKey={f => f.id}
        loading={list.isLoading}
        error={list.error}
        onRetry={() => void list.refetch()}
        meta={list.meta}
        onPageChange={setPage}
        empty={
          <EmptyState
            icon={filtered ? <CalendarOff /> : <Coffee />}
            title={filtered ? "No free periods match" : "No free periods"}
            message={
              filtered
                ? "Try another section or dates."
                : "A period is marked free from Cover a period, when nobody of the section can take it."
            }
          />
        }
        columns={[
          { key: "date", header: "Date", render: f => <span className="nowrap">{formatDate(f.date)}</span> },
          { key: "section", header: "Section", render: f => f.section.label },
          { key: "label", header: "Period", render: f => f.label },
          {
            key: "reason",
            header: "Reason",
            render: f => (
              <div>
                <div>{f.reason}</div>
                {f.lockOverride && (
                  <div className="small muted">
                    Changed after lock{f.lockOverride.byName ? ` by ${f.lockOverride.byName}` : ""}:{" "}
                    {f.lockOverride.reason}
                  </div>
                )}
              </div>
            )
          },
          {
            key: "markedAt",
            header: "Marked",
            render: f => (
              <div className="small muted">
                <div className="nowrap">{formatDateTime(f.markedAt)}</div>
                {f.markedByName && <div>by {f.markedByName}</div>}
              </div>
            )
          },
          {
            key: "actions",
            header: "",
            align: "right",
            render: f =>
              canFree(f) && (
                <Button size="sm" variant="ghost" onClick={() => setRemoving(f)}>
                  Remove
                </Button>
              )
          }
        ]}
      />
      {removing && (
        <RemoveFreeDialog
          key={removing.id}
          target={{
            id: removing.id,
            label: removing.label,
            sectionLabel: removing.section.label,
            date: removing.date,
            reason: removing.reason
          }}
          locked={lock.isLocked(removing.date, todayIso())}
          onClose={() => setRemoving(null)}
        />
      )}
    </Card>
  );
}
