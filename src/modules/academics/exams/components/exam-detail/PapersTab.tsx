import { useMemo, useState } from "react";
import { FileSpreadsheet, MoreHorizontal, Pencil, PenLine, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  Menu,
  MenuItem,
  Select,
  SkeletonBlock,
  useConfirm,
  useToast,
  type Column
} from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { useSectionOptions } from "../../../shared/hooks/useSectionOptions";
import { sectionTitle } from "../../../shared/utils/sectionTitle";
import { useTeachingSections } from "../../../marks/api/marks";
import {
  componentLabel,
  deletePaper,
  marksLabel,
  papersPath,
  timeRange,
  useExamPapers,
  type Exam,
  type ExamPaper
} from "../../api/exams";
import { PaperDrawer } from "../PaperDrawer";
import { GenerateExamTimetableButton } from "../../../scheduling";

const marksLink = (p: ExamPaper) => `/academics/marks?examId=${p.examId}&sectionId=${p.sectionId}&paperId=${p.id}`;

/* The exam's papers, section by section, with marks entry and paper actions */
export function PapersTab({ exam }: { exam: Exam }) {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const { readOnly } = useAcademicYear();
  const [sectionId, setSectionId] = useState("");
  const papers = useExamPapers(exam.id);
  const { byId: sectionsById, options: sectionOptions } = useSectionOptions();
  const teaching = useTeachingSections();
  const [drawer, setDrawer] = useState<{
    paper: ExamPaper | null;
    sectionId?: string;
  } | null>(null);
  const canManage = can("academics.exams.managePapers") && !readOnly;
  const canRecord = can("academics.marks.record") && !readOnly;

  /* Sections in class order, each with its papers in the order they are written (date, then
     time; papers without a date last, by display code) */
  const groups = useMemo(() => {
    const bySection = new Map<string, ExamPaper[]>();
    for (const p of papers.data ?? []) {
      if (sectionId && p.sectionId !== sectionId) continue;
      if (!bySection.has(p.sectionId)) bySection.set(p.sectionId, []);
      bySection.get(p.sectionId)!.push(p);
    }
    const order = (id: string) => {
      const s = sectionsById.get(id);
      return s ? `${String(s.class?.classOrder ?? 0).padStart(3, "0")}${s.sectionName}` : `zzz${id}`;
    };
    return [...bySection.entries()]
      .sort((a, b) => order(a[0]).localeCompare(order(b[0])))
      .map(([id, rows]) => ({
        sectionId: id,
        papers: rows.sort(
          (a, b) =>
            (a.examDate ?? "9999").localeCompare(b.examDate ?? "9999") ||
            (a.startTime ?? "99").localeCompare(b.startTime ?? "99") ||
            a.displayCode.localeCompare(b.displayCode)
        )
      }));
  }, [papers.data, sectionId, sectionsById]);

  const sectionName = (id: string, fallback: string) => {
    const s = sectionsById.get(id);
    return s ? sectionTitle(s) : `Section ${fallback}`;
  };

  const remove = async (p: ExamPaper) => {
    const ok = await confirm({
      title: `Remove ${p.displayCode}?`,
      message: `${p.subject.subjectName}${p.component ? ` (${componentLabel(p.component).toLowerCase()})` : ""} is taken off ${exam.examName} for ${sectionName(p.sectionId, p.section.sectionName)}. A paper with recorded marks can't be removed.`,
      confirmLabel: "Remove paper"
    });
    if (!ok) return;
    try {
      const res = await deletePaper({ examId: exam.id, paperId: p.id });
      await qc.invalidateQueries({
        predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(papersPath(exam.id))
      });
      toast.success(res.message || `${p.displayCode} removed`);
    } catch (err) {
      toast.error(err);
    }
  };

  const columns: Column<ExamPaper>[] = [
    {
      key: "displayCode",
      header: "Code",
      width: 190,
      render: p => <span className="mono small">{p.displayCode}</span>
    },
    {
      key: "subject",
      header: "Subject",
      render: p => (
        <span>
          {p.subject.subjectName}
          {p.component && <span className="muted"> · {componentLabel(p.component)}</span>}
        </span>
      )
    },
    {
      key: "date",
      header: "Date",
      render: p =>
        p.examDate ? <span className="nowrap">{formatDate(p.examDate)}</span> : <span className="muted">Not set</span>
    },
    {
      key: "time",
      header: "Time",
      render: p => <span className="nowrap">{timeRange(p) || <span className="muted">—</span>}</span>
    },
    {
      key: "room",
      header: "Room",
      render: p => p.room ?? <span className="muted">—</span>
    },
    {
      key: "marks",
      header: "Max (pass)",
      align: "right",
      render: p => (p.gradingType === "GRADE" ? <Badge>Grade only</Badge> : marksLabel(p))
    },
    {
      key: "actions",
      header: "",
      align: "right",
      width: 150,
      render: p => {
        const mark = canRecord && teaching.canMark(p.sectionId, p.subjectId);
        if (!mark && !canManage) return null;
        return (
          <div className="row-actions" onClick={ev => ev.stopPropagation()}>
            {mark && (
              <ButtonLink size="sm" variant="ghost" icon={<PenLine />} to={marksLink(p)}>
                Marks
              </ButtonLink>
            )}
            {canManage && (
              <Menu
                trigger={toggle => (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<MoreHorizontal />}
                    onClick={toggle}
                    aria-label={`More actions for ${p.displayCode}`}
                    title="More"
                  />
                )}
              >
                {close => (
                  <>
                    <MenuItem
                      icon={<Pencil />}
                      onClick={() => {
                        close();
                        setDrawer({ paper: p });
                      }}
                    >
                      Edit date, time and marks
                    </MenuItem>
                    <MenuItem
                      icon={<Trash2 />}
                      danger
                      onClick={() => {
                        close();
                        void remove(p);
                      }}
                    >
                      Remove paper
                    </MenuItem>
                  </>
                )}
              </Menu>
            )}
          </div>
        );
      }
    }
  ];

  const shownSections = new Set((papers.data ?? []).map(p => p.sectionId));
  const filterOptions = sectionOptions.filter(o => shownSections.has(o.value));
  const withActions = canManage || canRecord;

  return (
    <div className="stack">
      <Card flush>
        <div className="filter-bar">
          <Select
            label="Section"
            className="select-sm"
            value={sectionId}
            onChange={ev => setSectionId(ev.target.value)}
            placeholder="All sections"
            options={filterOptions}
          />
          <div style={{ flex: 1 }} />
          <GenerateExamTimetableButton exam={exam} />
          {canManage && (
            <Button
              variant="primary"
              icon={<Plus />}
              onClick={() => setDrawer({ paper: null, sectionId: sectionId || undefined })}
            >
              Add paper
            </Button>
          )}
        </div>
        {papers.error ? (
          <ErrorState error={papers.error} onRetry={() => void papers.refetch()} />
        ) : papers.isLoading ? (
          <SkeletonBlock lines={6} />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<FileSpreadsheet />}
            title={sectionId ? "This section has no papers in this exam." : "No papers yet"}
            message={
              sectionId
                ? undefined
                : canManage
                  ? "Add a paper for each subject a section sits: its date, time, room and marks."
                  : teaching.teacher
                    ? "None of your sections sits this exam yet."
                    : "Papers appear here once they are added."
            }
            actions={
              canManage &&
              !sectionId && (
                <Button variant="primary" icon={<Plus />} onClick={() => setDrawer({ paper: null })}>
                  Add paper
                </Button>
              )
            }
          />
        ) : null}
      </Card>
      {groups.map(g => (
        <Card
          key={g.sectionId}
          flush
          title={sectionName(g.sectionId, g.papers[0].section.sectionName)}
          subtitle={`${g.papers.length} paper${g.papers.length === 1 ? "" : "s"}`}
          actions={
            canManage && (
              <Button size="sm" icon={<Plus />} onClick={() => setDrawer({ paper: null, sectionId: g.sectionId })}>
                Add paper
              </Button>
            )
          }
        >
          <DataTable
            columns={columns.filter(c => withActions || c.key !== "actions")}
            rows={g.papers}
            rowKey={p => p.id}
          />
        </Card>
      ))}
      {drawer && (
        <PaperDrawer
          open
          exam={exam}
          paper={drawer.paper}
          defaultSectionId={drawer.sectionId}
          onClose={() => setDrawer(null)}
        />
      )}
    </div>
  );
}
