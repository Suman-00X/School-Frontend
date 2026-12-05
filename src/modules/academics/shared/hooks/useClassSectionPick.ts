import { useSectionOptions } from "./useSectionOptions";

/* A class, then one of its sections, from ?class= and ?section=. Only classes with sections in
   the header's year (for a teacher: the ones they teach in). An old link may name only the
   section; with no section picked, the class's first one is. */
export function useClassSectionPick(classParam: string, sectionParam: string) {
  const { sections, byId, isLoading } = useSectionOptions();
  /* Sections come in class order, so classes do too */
  const classes = sections.reduce<{ id: string; name: string }[]>(
    (out, s) =>
      out.some(c => c.id === s.classId) ? out : [...out, { id: s.classId, name: s.class?.className ?? "Class" }],
    []
  );
  const classId = classParam || byId.get(sectionParam)?.classId || "";
  const classSections = sections.filter(s => s.classId === classId);
  const sectionId = classSections.some(s => s.id === sectionParam) ? sectionParam : (classSections[0]?.id ?? "");
  return {
    classes,
    classId,
    className: classes.find(c => c.id === classId)?.name,
    classSections,
    sectionId,
    isLoading
  };
}

export type ClassSectionPick = ReturnType<typeof useClassSectionPick>;
