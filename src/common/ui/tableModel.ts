/* DataTable's decisions that need no React (unit-tested in test/unit/tableModel.test.ts) */

export type ColumnShape = {
  key: string;
  header: unknown;
  align?: "left" | "right" | "center";
  className?: string;
  primary?: boolean;
  action?: boolean;
  label?: string;
  hideOnPhone?: boolean;
};

/* How each column shows. The primary column holds the record's name: the link (or button) that
   opens the row, and the card's title on a phone. Action columns hold the row's buttons: the
   foot of the card on a phone. The rest are label/value lines on a phone. */
export function columnRoles(columns: ColumnShape[]) {
  const isAction = (c: ColumnShape, i: number) =>
    c.action ?? (c.key === "actions" || (i === columns.length - 1 && i > 0 && c.header === ""));
  const actions = new Set(columns.filter(isAction).map(c => c.key));
  const primary = (columns.find(c => c.primary) ?? columns.find(c => !actions.has(c.key)))?.key;
  return {
    primary,
    actions,
    className: (c: ColumnShape) =>
      [
        c.align && `align-${c.align}`,
        c.className,
        c.key === primary && "cell-primary",
        actions.has(c.key) && "cell-actions",
        c.hideOnPhone && "cell-phone-hidden"
      ]
        .filter(Boolean)
        .join(" ") || undefined,
    /* No label on the title or the actions, or under an empty header */
    label: (c: ColumnShape) =>
      c.key === primary || actions.has(c.key)
        ? undefined
        : (c.label ?? (typeof c.header === "string" && c.header ? c.header : undefined))
  };
}

/* ?sort=field or field:asc / field:desc (the API's list sort) */
export type SortDir = "asc" | "desc";
export function parseSort(sort: string | undefined): { field: string; dir: SortDir } | null {
  if (!sort) return null;
  const [field, dir] = sort.split(":");
  return field ? { field, dir: dir === "desc" ? "desc" : "asc" } : null;
}

/* A click on a column's header: sort by it (in its first direction), or turn the order round */
export function nextSort(current: string | undefined, field: string, first: SortDir = "asc"): string {
  const now = parseSort(current);
  const dir = now?.field === field ? (now.dir === "asc" ? "desc" : "asc") : first;
  return `${field}:${dir}`;
}

/* aria-sort of a sortable column's header */
export function ariaSort(current: string | undefined, field: string): "ascending" | "descending" | "none" {
  const now = parseSort(current);
  return now?.field === field ? (now.dir === "asc" ? "ascending" : "descending") : "none";
}
