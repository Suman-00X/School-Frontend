import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAll } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { Option } from "@/common/ui";

/* Options for the invoice filters and the generation wizard. Fee structures belong to the
   header's academic year; the setup pages own them, these only read. (Installment plan
   options come from the installment-plans submodule.) */

export type StructureOption = {
  id: string;
  name: string;
  classId: string;
  academicYearId: string;
  kind?: "CLASS" | "TRANSPORT" | "HOSTEL";
};

export function useStructureOptions(enabled = true) {
  const { can } = useAuth();
  const allowed = enabled && can("finance.feeStructures.read");
  const q = useQuery({
    queryKey: ["/finance/fee-structures", { all: true }],
    enabled: allowed,
    staleTime: 60_000,
    queryFn: () => fetchAll<StructureOption>("/finance/fee-structures", {}, { maxPages: 10 })
  });
  const options = useMemo<Option[]>(() => (q.data ?? []).map(s => ({ value: s.id, label: s.name })), [q.data]);
  const byId = useMemo(() => new Map((q.data ?? []).map(s => [s.id, s])), [q.data]);
  return { allowed, options, byId, structures: q.data ?? [], isLoading: q.isLoading };
}

/* A section's active students (GET /academics/enrollments?sectionId=) */
export type RosterRow = {
  id: string;
  studentId: string;
  rollNumber: string | null;
  status: string;
  student: { id: string; studentCode: string; admissionNumber: string; user: { firstName: string; lastName: string } };
};

export function useSectionRoster(sectionId: string | null) {
  return useQuery({
    queryKey: ["/academics/enrollments", { sectionId, all: true, status: "ACTIVE" }],
    enabled: !!sectionId,
    staleTime: 60_000,
    queryFn: async () =>
      (await fetchAll<RosterRow>("/academics/enrollments", { sectionId }, { maxPages: 10 })).filter(
        r => r.status === "ACTIVE"
      )
  });
}
