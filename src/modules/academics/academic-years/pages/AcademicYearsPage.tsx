import { useState, type ReactNode } from "react";
import { Archive, ArchiveRestore, CalendarCheck, MoreHorizontal, Pencil, Plus } from "lucide-react";
import type { AcademicYear } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiList, useListParams } from "@/common/hooks";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Menu,
  MenuItem,
  Page,
  PageHeader,
  useConfirm,
  useToast
} from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import {
  ACADEMIC_YEARS_PATH,
  archiveAcademicYear,
  offDaysLabel,
  restoreAcademicYear,
  updateAcademicYear,
  useAcademicYearMutation,
  type AcademicYearRecord
} from "../api/academicYears";
import { AcademicYearDrawer, type AcademicYearDraft } from "../components/AcademicYearDrawer";
import { YearEndCard } from "../components/YearEndCard";
import { nextYearDates } from "../utils/yearName";

const MONTH_MS = 30 * 86_400_000;

/* Teachers keep last year's sections for a month after it stops being current */
const teacherAccessUntil = (y: AcademicYearRecord) => {
  if (!y.currentUntil || y.isCurrent) return null;
  const until = new Date(y.currentUntil).getTime() + MONTH_MS;
  return until > Date.now() ? new Date(until).toISOString() : null;
};

/* AC-01 · Academic years (Academics › Setup) */
export default function AcademicYearsPage() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { params, setPage } = useListParams({});
  const list = useApiList<AcademicYearRecord>(ACADEMIC_YEARS_PATH, { page: params.page, limit: params.limit });
  const [drawer, setDrawer] = useState<{ year: AcademicYearRecord | null; draft?: AcademicYearDraft } | null>(null);

  const canCreate = can("academics.academicYears.create");
  const canUpdate = can("academics.academicYears.update");
  const canArchive = can("academics.academicYears.archive");

  const makeCurrent = useAcademicYearMutation(updateAcademicYear, { everything: () => true });
  const archive = useAcademicYearMutation(archiveAcademicYear, { everything: () => true });
  const restore = useAcademicYearMutation(restoreAcademicYear, { everything: () => true });
  const handlers = {
    onSuccess: (res: { message: string }) => toast.success(res.message),
    onError: (e: unknown) => toast.error(e)
  };

  const current = list.rows?.find(y => y.isCurrent);

  /* The year after `closing`, with its weekly off days when that row is on this page */
  const newYearAfter = (closing: AcademicYear) => {
    const before = list.rows?.find(y => y.id === closing.id);
    const offDays = before && { weeklyOffDays: before.weeklyOffDays, offSaturdays: before.offSaturdays ?? [] };
    setDrawer({ year: null, draft: { ...nextYearDates(closing.endDate), ...offDays } });
  };

  const askMakeCurrent = async (y: AcademicYear) => {
    const ok = await confirm({
      title: `Make ${y.yearName} the current year?`,
      message: current
        ? `${y.yearName} becomes the current year. ${current.yearName} stops being current. Teachers keep their ${current.yearName} sections for one month.`
        : `${y.yearName} becomes the current year, the default on every page.`,
      confirmLabel: "Make current",
      tone: "primary"
    });
    if (ok) makeCurrent.mutate({ id: y.id, version: y.updatedAt, isCurrent: true }, handlers);
  };

  const askArchive = async (y: AcademicYear) => {
    const ok = await confirm({
      title: `Archive ${y.yearName}?`,
      message: `Attendance, marks, enrollments and the rest of ${y.yearName}'s academic records become read-only. Fees stay payable. You can unarchive it later.`,
      confirmLabel: "Archive year"
    });
    if (ok) archive.mutate(y.id, handlers);
  };

  const askRestore = async (y: AcademicYearRecord) => {
    const ok = await confirm({
      title: `Unarchive ${y.yearName}?`,
      message: `${y.yearName}'s academic records become editable again.`,
      confirmLabel: "Unarchive",
      tone: "primary"
    });
    if (ok) restore.mutate(y.id, handlers);
  };

  /* Edit sits on the row as a pen; the rarer actions stay in the menu */
  const rowActions = (y: AcademicYearRecord) => {
    const canEdit = canUpdate && !y.archivedAt;
    const items = [
      canUpdate &&
        !y.isCurrent &&
        !y.archivedAt && { label: "Make current", icon: <CalendarCheck />, run: () => void askMakeCurrent(y) },
      canArchive &&
        !y.archivedAt &&
        !y.isCurrent && { label: "Archive", icon: <Archive />, run: () => void askArchive(y), danger: true },
      canArchive && y.archivedAt && { label: "Unarchive", icon: <ArchiveRestore />, run: () => void askRestore(y) }
    ].filter(Boolean) as { label: string; icon: ReactNode; run: () => void; danger?: boolean }[];
    if (!canEdit && !items.length) return null;
    return (
      <div className="row-actions" onClick={e => e.stopPropagation()}>
        {canEdit && (
          <Button
            size="sm"
            variant="ghost"
            icon={<Pencil />}
            onClick={() => setDrawer({ year: y })}
            aria-label={`Edit ${y.yearName}`}
            title="Edit"
          />
        )}
        {items.length > 0 && (
          <Menu
            trigger={toggle => (
              <Button
                size="sm"
                variant="ghost"
                icon={<MoreHorizontal />}
                onClick={toggle}
                aria-label={`More actions for ${y.yearName}`}
                title="More"
              />
            )}
          >
            {close =>
              items.map(i => (
                <MenuItem
                  key={i.label}
                  icon={i.icon}
                  danger={i.danger}
                  onClick={() => {
                    close();
                    i.run();
                  }}
                >
                  {i.label}
                </MenuItem>
              ))
            }
          </Menu>
        )}
      </div>
    );
  };

  return (
    <Page>
      {/* A section of Academics › Setup: the side list sits on the left */}
      <PageHeader
        title="Academic years"
        subtitle="The school year's dates and weekly off days. Names come from the dates (2026-27). The current year is the default everywhere."
        actions={
          canCreate && (
            <Button variant="primary" icon={<Plus />} onClick={() => setDrawer({ year: null })}>
              New year
            </Button>
          )
        }
      />
      <Card flush>
        <DataTable
          rows={list.rows}
          rowKey={y => y.id}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          meta={list.meta}
          onPageChange={setPage}
          onRowClick={y => setDrawer({ year: y })}
          empty={
            <EmptyState
              title="No academic years yet"
              message="Create the school year first: sections, enrollments and admissions all belong to a year."
              actions={
                canCreate && (
                  <Button variant="primary" icon={<Plus />} onClick={() => setDrawer({ year: null })}>
                    New year
                  </Button>
                )
              }
            />
          }
          columns={[
            {
              key: "yearName",
              header: "Year",
              render: y => {
                const until = teacherAccessUntil(y);
                return (
                  <div className="row">
                    <strong>{y.yearName}</strong>
                    {y.isCurrent && <Badge tone="success">Current</Badge>}
                    {y.archivedAt && <Badge>Archived</Badge>}
                    {until && <Badge tone="info">Teacher access until {formatDate(until)}</Badge>}
                  </div>
                );
              }
            },
            {
              key: "dates",
              header: "Dates",
              render: y => (
                <span className="nowrap">
                  {formatDate(y.startDate)} – {formatDate(y.endDate)}
                </span>
              )
            },
            { key: "weeklyOffDays", header: "Weekly off", render: y => offDaysLabel(y.weeklyOffDays, y.offSaturdays) },
            {
              key: "description",
              header: "Description",
              render: y => <span className="muted">{y.description || "—"}</span>
            },
            { key: "actions", header: "", align: "right", width: 84, render: rowActions }
          ]}
        />
      </Card>
      {/* Below the table, so it never pushes the list down */}
      <YearEndCard
        onNewYear={canCreate ? newYearAfter : undefined}
        onMakeCurrent={y => void askMakeCurrent(y)}
        onArchive={y => void askArchive(y)}
      />
      <AcademicYearDrawer
        open={!!drawer}
        year={drawer?.year ?? null}
        draft={drawer?.draft}
        canEdit={canUpdate}
        onClose={() => setDrawer(null)}
      />
    </Page>
  );
}
