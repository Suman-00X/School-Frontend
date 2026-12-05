/* AC-13 · Exams and papers: one exam, its papers by section and its date sheet */
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { DrillHeader } from "@/common/layout/ShellHeader";
import { ErrorState, Page, SkeletonBlock, useTabParam, type TabItem } from "@/common/ui";
import { EXAMS_PATH, useExam } from "../api/exams";
import { ExamDrawer } from "../components/ExamDrawer";
import { useRemoveExam } from "../hooks/useRemoveExam";
import { DateSheetTab } from "../components/exam-detail/DateSheetTab";
import { ExamHeaderCard } from "../components/exam-detail/ExamHeaderCard";
import { PapersTab } from "../components/exam-detail/PapersTab";
import { AdmitCardsTab } from "../../admit-cards";

export default function ExamDetailPage() {
  const { examId = "" } = useParams();
  const { can } = useAuth();
  const { readOnly } = useAcademicYear();
  const exam = useExam(examId);
  const [editing, setEditing] = useState(false);
  const navigate = useNavigate();
  const removeExam = useRemoveExam();

  const tabs: TabItem[] = [
    { id: "papers", label: "Papers" },
    { id: "datesheet", label: "Date sheet" },
    ...(can("academics.admitCards.read") ? [{ id: "admit-cards", label: "Admit cards" }] : [])
  ];
  const [tab, setTab] = useTabParam(tabs);
  const e = exam.data;
  const header = (
    <DrillHeader
      back={EXAMS_PATH}
      backLabel="Back to exams"
      title={<span className="exam-drill-title">{e?.examName ?? ""}</span>}
      tabs={tabs}
      value={tab}
      onChange={setTab}
    />
  );

  if (exam.error)
    return (
      <Page>
        {header}
        <ErrorState error={exam.error} onRetry={() => void exam.refetch()} />
      </Page>
    );

  const canEdit = can("academics.exams.update") && !readOnly;
  const canRemove = can("academics.exams.remove") && !readOnly;
  return (
    <Page>
      {header}
      <ExamHeaderCard
        exam={e}
        onEdit={canEdit ? () => setEditing(true) : undefined}
        onRemove={
          canRemove && e
            ? () => void removeExam(e, { onRemoved: () => navigate(EXAMS_PATH, { replace: true }) })
            : undefined
        }
      />
      {!e ? (
        <SkeletonBlock lines={8} />
      ) : tab === "papers" ? (
        <PapersTab exam={e} />
      ) : tab === "admit-cards" ? (
        <AdmitCardsTab exam={e} />
      ) : (
        <DateSheetTab exam={e} />
      )}
      {e && <ExamDrawer open={editing} exam={e} onClose={() => setEditing(false)} />}
    </Page>
  );
}
