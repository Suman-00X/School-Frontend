import { useMemo } from "react";
import { useAuth } from "@/common/auth";
import { useApiGet, useServerSearch } from "@/common/hooks";
import type { Option } from "@/common/ui";
import type { Schemas } from "@/common/api/contract";
import { fullName } from "@/common/utils/format";
import { segment } from "@/common/api";

/* The fields every module needs to name a student */
export type StudentRef = Pick<Schemas["Student"], "id" | "userId" | "studentCode" | "admissionNumber" | "user">;

export const studentName = (s: Pick<StudentRef, "user">) => fullName(s.user);

const STUDENTS_PATH = "/users/students";
export const studentOption = (s: StudentRef): Option => ({
  value: s.id,
  label: studentName(s),
  description: s.admissionNumber
});

/* Students the person may list (a teacher: their sections only), searched on the server as they
   type: 20 matches by name, admission number, code, email, phone or roll number, plus the chosen
   ones (fetched by id), never the whole school. `options`: the chosen first, then the matches. */
export function useStudentSearch(chosen: (string | null | undefined)[] = [], enabled = true) {
  const { can } = useAuth();
  const allowed = enabled && can("users.students.read");
  const s = useServerSearch<StudentRef>(STUDENTS_PATH, {
    chosen,
    enabled: allowed,
    query: { sort: "name" },
    idOf: r => r.id
  });
  const options = useMemo(() => {
    const seen = new Set<string>();
    return [...s.chosen, ...s.matches].filter(r => !seen.has(r.id) && !!seen.add(r.id)).map(studentOption);
  }, [s.chosen, s.matches]);
  return {
    allowed,
    options,
    onSearch: s.setSearch,
    records: s.chosen,
    matches: s.matches,
    total: s.total,
    isLoading: s.isLoading,
    error: s.error
  };
}

/* One student by id (the chosen one in a form), or undefined */
export function useStudentRecord(studentId: string | null | undefined) {
  const { can } = useAuth();
  return useApiGet<StudentRef>(
    studentId && can("users.students.read") ? `${STUDENTS_PATH}/${segment(studentId)}` : null
  ).data;
}
