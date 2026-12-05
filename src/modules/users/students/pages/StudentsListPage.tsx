import { useEffect, useState } from "react";
import { ChevronDown, Download, FileUp, GraduationCap, UserPlus } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useDebounce, useListParams } from "@/common/hooks";
import { api } from "@/common/api";
import {
  Button,
  ButtonLink,
  Card,
  DataTable,
  EmptyState,
  Menu,
  MenuItem,
  Page,
  PageHeader,
  PersonCell,
  SearchInput,
  Switch,
  useToast,
  type Column
} from "@/common/ui";
import { formatDate, fullName } from "@/common/utils/format";
import { InviteButton, SlipsButton } from "@/modules/auth";
import { useStudents, type Student } from "../api/students";
import { SectionPickers, SectionRosterTable } from "../components/SectionRoster";

/* PE-01: every student, searched by name, admission number, student code, email, phone or
   current roll number; or one section's roster */
export default function StudentsListPage() {
  const { can } = useAuth();
  const { params, setParam, setParams, setPage } = useListParams({
    view: "",
    classId: "",
    sectionId: "",
    search: "",
    sort: ""
  });
  const bySection = params.view === "section";
  const canBrowse =
    can("academics.enrollments.read") && can("academics.classes.read") && can("academics.sections.read");
  const [search, setSearch] = useState(params.search);
  const debounced = useDebounce(search.trim(), 300);
  useEffect(() => {
    if (debounced !== params.search) setParam("search", debounced);
  }, [debounced, params.search, setParam]);
  const list = useStudents(
    { page: params.page, limit: params.limit, search: params.search, sort: params.sort },
    !bySection
  );

  /* Selection is by account (what invitations take); names label the skipped dialog across pages */
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [names, setNames] = useState<Record<string, string>>({});
  const select = (next: Set<string>) => {
    setSelected(next);
    setNames(n => ({ ...n, ...Object.fromEntries((list.rows ?? []).map(r => [r.userId, fullName(r.user)])) }));
  };

  const columns: Column<Student>[] = [
    {
      key: "studentCode",
      sortKey: "studentCode",
      header: "Student code",
      width: 150,
      render: s => <span className="mono">{s.studentCode}</span>
    },
    { key: "admissionNumber", sortKey: "admissionNumber", header: "Admission no.", width: 130 },
    {
      key: "name",
      primary: true,
      sortKey: "name",
      header: "Name",
      render: s => <PersonCell name={fullName(s.user)} />
    },
    /* Contact columns only for those who may read them (users.students.readContact) */
    ...(can("users.students.readContact")
      ? ([
          { key: "email", header: "Email", render: s => s.user.email ?? <span className="muted">—</span> },
          { key: "phone", header: "Phone", render: s => s.user.phone ?? <span className="muted">—</span> }
        ] satisfies Column<Student>[])
      : []),
    {
      key: "admissionDate",
      sortKey: "admissionDate",
      sortFirst: "desc",
      header: "Admitted",
      width: 120,
      render: s => (s.admissionDate ? formatDate(s.admissionDate) : <span className="muted">—</span>)
    }
  ];

  const admitButton = (primary: boolean) =>
    can("users.students.admit") && (
      <ButtonLink to="/users/students/new" variant={primary ? "primary" : "default"} icon={<UserPlus />}>
        Admit student
      </ButtonLink>
    );
  const importButton = can("administration.imports.create") && (
    <ButtonLink to="/administration/imports" icon={<FileUp />}>
      Import
    </ButtonLink>
  );

  return (
    <Page>
      <PageHeader
        title="Students"
        subtitle="Everyone admitted to the school, or one section's roster for the selected year."
        actions={
          <>
            {importButton}
            {can("reports.exports.students") && <ExportMenu />}
            {admitButton(true)}
          </>
        }
      />
      <Card flush>
        {/* One filter bar for both views: the view switch, the section pickers (kept in place,
            hidden, while browsing everyone) and the search (hidden while browsing a section), so
            switching never inserts anything above the table */}
        <div className="filter-bar" style={{ alignItems: "flex-end" }}>
          {canBrowse && (
            <>
              <div className="field" style={{ minWidth: 0 }}>
                <span className="field-label">View</span>
                <div style={{ height: 30, display: "flex", alignItems: "center" }}>
                  <Switch
                    label="Browse by section"
                    checked={bySection}
                    onChange={on => setParams({ view: on ? "section" : "", classId: "", sectionId: "" })}
                  />
                </div>
              </div>
              <SectionPickers
                visible={bySection}
                classId={params.classId}
                sectionId={params.sectionId}
                onChange={setParams}
              />
            </>
          )}
          <div
            className={bySection ? "filter-reserved" : undefined}
            style={{ marginLeft: canBrowse ? "auto" : undefined, visibility: bySection ? "hidden" : undefined }}
            aria-hidden={bySection || undefined}
          >
            <SearchInput
              placeholder={
                can("users.students.readContact")
                  ? "Name, admission, roll number or email"
                  : "Name, admission or roll number"
              }
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search students"
            />
          </div>
        </div>
        {bySection ? (
          <SectionRosterTable sectionId={params.sectionId} page={params.page} onPageChange={setPage} />
        ) : (
          <DataTable
            columns={columns}
            rows={list.rows}
            rowKey={s => s.userId}
            loading={list.isLoading}
            error={list.error}
            onRetry={() => void list.refetch()}
            meta={list.meta}
            onPageChange={setPage}
            sort={params.sort}
            onSortChange={s => setParam("sort", s)}
            rowHref={s => `/users/students/${s.id}`}
            selection={
              can("auth.credentials.invite") || can("auth.slips.issue") ? { selected, onChange: select } : undefined
            }
            bulkActions={
              <>
                <InviteButton size="sm" userIds={[...selected]} names={names} onDone={() => setSelected(new Set())} />
                {/* AUD-013: no email? a printed first sign-in slip */}
                <SlipsButton size="sm" userIds={[...selected]} onDone={() => setSelected(new Set())} />
              </>
            }
            empty={
              params.search ? (
                <EmptyState
                  icon={<GraduationCap />}
                  title="No students match"
                  message="Try part of the name, the admission or roll number, or the email."
                />
              ) : (
                <EmptyState
                  icon={<GraduationCap />}
                  title="No students yet"
                  message="Admit students one by one, or import a class list from a CSV file."
                  actions={
                    <>
                      {admitButton(true)}
                      {importButton}
                    </>
                  }
                />
              )
            }
          />
        )}
      </Card>
    </Page>
  );
}

/* Export the list for the header's year (XLSX or CSV) */
function ExportMenu() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (format: "xlsx" | "csv") => {
    setBusy(true);
    try {
      await api.download("/reports/exports/students", { format }, `students.${format}`);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Menu
      trigger={(toggle, open) => (
        <Button icon={<Download />} loading={busy} onClick={toggle} aria-expanded={open} aria-haspopup="menu">
          Export <ChevronDown size={14} />
        </Button>
      )}
    >
      {close => (
        <>
          <MenuItem
            onClick={() => {
              close();
              void run("xlsx");
            }}
          >
            Excel (.xlsx)
          </MenuItem>
          <MenuItem
            onClick={() => {
              close();
              void run("csv");
            }}
          >
            CSV
          </MenuItem>
        </>
      )}
    </Menu>
  );
}
