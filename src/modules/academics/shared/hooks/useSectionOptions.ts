import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAll } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { Option } from "@/common/ui";
import type { Section } from "../../classes/api/sections";
import { sectionTitle } from "../utils/sectionTitle";

/* Every section of the header's academic year the person may see (a teacher: the ones they
   teach in), in class order then section name */
export function useSectionOptions(enabled = true) {
  const { can } = useAuth();
  const allowed = enabled && can("academics.sections.read");
  const q = useQuery({
    queryKey: ["/academics/sections", { all: true }],
    enabled: allowed,
    staleTime: 60_000,
    queryFn: async () =>
      (await fetchAll<Section>("/academics/sections")).sort(
        (a, b) => (a.class?.classOrder ?? 0) - (b.class?.classOrder ?? 0) || a.sectionName.localeCompare(b.sectionName)
      )
  });
  const sections = q.data;
  const options = useMemo<Option[]>(
    () => (sections ?? []).map(s => ({ value: s.id, label: sectionTitle(s) })),
    [sections]
  );
  const byId = useMemo(() => new Map((sections ?? []).map(s => [s.id, s])), [sections]);
  return { allowed, sections: sections ?? [], options, byId, isLoading: q.isLoading, error: q.error };
}
