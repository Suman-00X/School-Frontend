import { useMemo } from "react";
import { useAuth } from "@/common/auth";
import { useApiList } from "@/common/hooks";
import type { Option } from "@/common/ui";
import { useSectionOptions } from "@/modules/academics";

type ClassRow = { id: string; className: string; classOrder: number };

/* Classes and sections for the audience pickers and for naming them in the list */
export function useAudienceOptions() {
  const { can } = useAuth();
  const classes = useApiList<ClassRow>(
    "/academics/classes",
    { page: 1, limit: 100 },
    { enabled: can("academics.classes.read") }
  );
  const sections = useSectionOptions();
  const classOptions = useMemo<Option[]>(
    () =>
      [...(classes.rows ?? [])]
        .sort((a, b) => a.classOrder - b.classOrder)
        .map(c => ({ value: c.id, label: c.className })),
    [classes.rows]
  );
  const classNames = useMemo(() => new Map(classOptions.map(o => [o.value, o.label])), [classOptions]);
  const sectionNames = useMemo(() => new Map(sections.options.map(o => [o.value, o.label])), [sections.options]);
  return { classOptions, sectionOptions: sections.options, classNames, sectionNames };
}
