import { useQueryClient } from "@tanstack/react-query";
import { useConfirm, useToast } from "@/common/ui";
import { deleteExam, EXAMS_PATH, examPath, type Exam } from "../api/exams";

/* Why an exam can't be removed, when the page already knows (U22): the server refuses it */
export const removeBlockedReason = (exam: Exam) =>
  exam.resultsPublishedAt ? "Its results are published. Withdraw them first to remove the exam." : null;

/* Confirm, delete, refresh every exam list. -> true once removed (the caller may leave the exam's page) */
export function useRemoveExam() {
  const confirm = useConfirm();
  const toast = useToast();
  const qc = useQueryClient();
  return async (exam: Exam, { onRemoved }: { onRemoved?: () => void } = {}) => {
    const ok = await confirm({
      title: `Remove ${exam.examName}?`,
      message:
        "The exam and its papers are removed. An exam with recorded marks or a place in an assessment scheme can't be removed.",
      confirmLabel: "Remove exam",
      tone: "danger"
    });
    if (!ok) return false;
    try {
      const res = await deleteExam(exam.id);
      onRemoved?.();
      qc.removeQueries({
        predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(examPath(exam.id))
      });
      await qc.invalidateQueries({
        predicate: q => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(EXAMS_PATH)
      });
      toast.success(res.message || `${exam.examName} removed`);
      return true;
    } catch (err) {
      toast.error(err);
      return false;
    }
  };
}
