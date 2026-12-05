import { useApiMutation } from "@/common/hooks";
import { useConfirm, useToast } from "@/common/ui";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";
import { sectionTitle } from "../../shared/utils/sectionTitle";
import {
  removeAssignment,
  TEACHER_ASSIGNMENTS_PATH,
  teacherName,
  type TeacherAssignment
} from "../api/teacherAssignments";

export function useRemoveAssignment() {
  const toast = useToast();
  const confirm = useConfirm();
  const { byId } = useSectionOptions();
  const remove = useApiMutation(removeAssignment, { invalidate: [TEACHER_ASSIGNMENTS_PATH] });
  return async (a: TeacherAssignment) => {
    const s = byId.get(a.sectionId);
    const where = s ? sectionTitle(s) : `section ${a.section.sectionName}`;
    const ok = await confirm({
      title: `Remove ${teacherName(a.teacher)} from ${a.subject.subjectName}?`,
      message: `${teacherName(a.teacher)} stops teaching ${a.subject.subjectName} in ${where}. The subject shows as unassigned until someone else is assigned.`,
      confirmLabel: "Remove"
    });
    if (ok) remove.mutate(a.id, { onSuccess: res => toast.success(res.message), onError: err => toast.error(err) });
  };
}
