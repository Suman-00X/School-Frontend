import { useSearchParams } from "react-router-dom";
import { useMyTeaching } from "../../shared/api/teaching";
import { useSectionOptions } from "../../shared/hooks/useSectionOptions";

/* The section from the URL, else the person's first section */
export function useSectionParam() {
  const [search, setSearch] = useSearchParams();
  const sections = useSectionOptions();
  const teaching = useMyTeaching();
  /* A class teacher (or deputy) starts on the section they lead */
  const led = teaching.scoped
    ? teaching.sections.find(s => (s.isClassTeacher || s.isDeputyClassTeacher) && sections.byId.has(s.sectionId))
        ?.sectionId
    : undefined;
  const sectionId = search.get("sectionId") ?? led ?? "";
  const set = (changes: Record<string, string | null>) =>
    setSearch(
      prev => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true }
    );
  return { sectionId, sections, search, set };
}
