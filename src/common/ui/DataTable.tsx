import type { MouseEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { ListMeta } from "@/common/api";
import { useOnline } from "@/common/hooks/useOnline";
import { Button } from "./Button";
import { ErrorState } from "./ErrorState";
import { EmptyState } from "./Feedback";
import { OfflineState } from "./Offline";
import { Skeleton } from "./Spinner";
import { ariaSort, columnRoles, nextSort, type SortDir } from "./tableModel";

export type Column<T> = {
  key: string;
  header: ReactNode;
  render?: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  width?: number | string;
  className?: string;
  /* The record's name (the card's title on phones). Default: the first column that is not an action */
  primary?: boolean;
  /* Buttons for the row (Pay, Renew, edit…): at the foot of the card on phones, never off-screen.
     Default: the "actions" column, or a last column without a header */
  action?: boolean;
  /* The cell's label on phones when the header is not plain text (an empty header shows none) */
  label?: string;
  /* Left out of the phone card (a detail the record page shows anyway) */
  hideOnPhone?: boolean;
  /* The API's sort field for this column: its header becomes a sort button (with `sort` and
     `onSortChange` on the table). sortFirst: the first direction (dates and amounts: "desc") */
  sortKey?: string;
  sortFirst?: SortDir;
};

export type Selection = {
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  /* Rows that can't be selected */
  isSelectable?: (id: string) => boolean;
};

/* Opening a record: `rowHref` (a page) or `onRowClick` (a drawer, a selection). Either way the
   primary cell (the record's name) is a real link or button, so the keyboard and screen readers
   reach it; a click anywhere else on the row does the same for a pointer.
   layout "cards" (default): below 641 px each row is a card (title, labelled values, its
   buttons at the foot), so nothing needs a sideways scroll on a phone. "scroll" keeps the
   columns (a grid whose columns are compared across rows) and scrolls sideways. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  error,
  onRetry,
  empty,
  onRowClick,
  rowHref,
  selection,
  bulkActions,
  meta,
  onPageChange,
  sort,
  onSortChange,
  layout = "cards"
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  /* The record's page (undefined: this row has none) */
  rowHref?: (row: T) => string | undefined;
  selection?: Selection;
  /* Shown in a bar above the table while rows are selected */
  bulkActions?: ReactNode;
  meta?: ListMeta;
  onPageChange?: (page: number) => void;
  /* The list's ?sort= (field or field:asc / field:desc), kept in the URL by the page
     (useListParams): columns with a sortKey become sortable */
  sort?: string;
  onSortChange?: (sort: string) => void;
  layout?: "cards" | "scroll";
}) {
  const online = useOnline();
  const navigate = useNavigate();
  const roles = columnRoles(columns);
  const sortable = !!onSortChange && columns.some(c => c.sortKey);
  if (error) return <ErrorState error={error} onRetry={onRetry} />;

  const list = rows ?? [];
  /* No rows yet: still loading, or waiting for the network. Then the table shows skeleton rows
     (and says it is offline), never its "nothing here" state, which only a finished load may show */
  const waiting = !rows && (!!loading || !online);
  const selectable = selection ? list.map(rowKey).filter(id => selection.isSelectable?.(id) ?? true) : [];
  const allChecked = !!selection && selectable.length > 0 && selectable.every(id => selection.selected.has(id));

  const toggleAll = () => {
    if (!selection) return;
    const next = new Set(selection.selected);
    if (allChecked) selectable.forEach(id => next.delete(id));
    else selectable.forEach(id => next.add(id));
    selection.onChange(next);
  };
  const toggle = (id: string) => {
    if (!selection) return;
    const next = new Set(selection.selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selection.onChange(next);
  };

  return (
    <div className="table-shell">
      {selection && selection.selected.size > 0 && (
        <div className="bulk-bar" role="toolbar" aria-label="Selected rows">
          <span className="row" style={{ gap: 10 }}>
            <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Select all rows" />
            {selection.selected.size} selected
          </span>
          <div className="row">
            {bulkActions}
            <Button size="sm" variant="ghost" onClick={() => selection.onChange(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}
      <div className="table-wrap">
        <table
          className={["table", layout === "cards" && "table-cards", selection && "has-check", sortable && "has-sort"]
            .filter(Boolean)
            .join(" ")}
        >
          <thead>
            <tr>
              {selection && (
                <th scope="col" className="cell-check">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={toggleAll}
                    aria-label="Select all rows"
                    disabled={!selectable.length}
                  />
                </th>
              )}
              {columns.map(c => {
                const sortKey = onSortChange && c.sortKey;
                if (!sortKey)
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      className={c.align ? `align-${c.align}` : undefined}
                      style={{ width: c.width }}
                    >
                      {c.header}
                    </th>
                  );
                const state = ariaSort(sort, sortKey);
                const Icon = state === "ascending" ? ArrowUp : state === "descending" ? ArrowDown : ArrowUpDown;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    className={[c.align && `align-${c.align}`, "th-sortable", state !== "none" && "is-sorted"]
                      .filter(Boolean)
                      .join(" ")}
                    style={{ width: c.width }}
                    aria-sort={state}
                  >
                    <button
                      type="button"
                      className="th-sort"
                      onClick={() => onSortChange(nextSort(sort, sortKey, c.sortFirst))}
                    >
                      {c.header}
                      <Icon aria-hidden />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {waiting
              ? Array.from({ length: online ? 5 : 2 }, (_, i) => (
                  <tr key={i}>
                    {selection && <td className="cell-check" />}
                    {columns.map(c => (
                      <td key={c.key} className={roles.className(c)} data-label={roles.label(c)}>
                        <div className="cell">
                          <Skeleton width="70%" />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))
              : list.map(row => {
                  const id = rowKey(row);
                  const checked = !!selection?.selected.has(id);
                  const href = rowHref?.(row);
                  const open = href ? () => navigate(href) : onRowClick ? () => onRowClick(row) : undefined;
                  return (
                    <tr
                      key={id}
                      className={[open && "clickable", checked && "selected"].filter(Boolean).join(" ") || undefined}
                      onClick={open ? e => rowClicked(e) && open() : undefined}
                    >
                      {selection && (
                        <td className="cell-check" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={selection.isSelectable ? !selection.isSelectable(id) : false}
                            onChange={() => toggle(id)}
                            aria-label="Select row"
                          />
                        </td>
                      )}
                      {columns.map(c => {
                        const content = c.render
                          ? c.render(row)
                          : (((row as Record<string, unknown>)[c.key] as ReactNode) ?? (
                              <span className="muted">—</span>
                            ));
                        return (
                          <td key={c.key} className={roles.className(c)} data-label={roles.label(c)}>
                            <div className="cell">
                              {c.key !== roles.primary || !open ? (
                                content
                              ) : href ? (
                                <Link to={href} className="row-link">
                                  {content}
                                </Link>
                              ) : (
                                <button type="button" className="row-link" onClick={open}>
                                  {content}
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
      {waiting && !online && (
        <div className="table-empty">
          <OfflineState what="This list" />
        </div>
      )}
      {!loading && !waiting && list.length === 0 && (
        <div className="table-empty">{empty ?? <EmptyState title="Nothing here yet" />}</div>
      )}
      {meta && onPageChange && meta.total > 0 && <Pagination meta={meta} onPageChange={onPageChange} />}
    </div>
  );
}

/* A click on the row itself opens it; one on a control inside it (a button, link, checkbox),
   in text being selected, or in something the row opened in a portal (a menu, a dialog) does not */
function rowClicked(e: MouseEvent<HTMLTableRowElement>) {
  const target = e.target as Element;
  if (!e.currentTarget.contains(target)) return false;
  const control = target.closest(
    "a[href], button, input, select, textarea, label, [role='button'], [role='checkbox'], [role='switch'], [role='menuitem']"
  );
  if (control && e.currentTarget.contains(control)) return false;
  return !window.getSelection()?.toString();
}

export function Pagination({ meta, onPageChange }: { meta: ListMeta; onPageChange: (page: number) => void }) {
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);
  return (
    <div className="table-footer">
      <span>
        {from}–{to} of {meta.total}
      </span>
      <div className="row">
        <Button
          size="sm"
          icon={<ChevronLeft />}
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          aria-label="Previous page"
        />
        <span>
          Page {meta.page} of {Math.max(meta.totalPages, 1)}
        </span>
        <Button
          size="sm"
          icon={<ChevronRight />}
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
          aria-label="Next page"
        />
      </div>
    </div>
  );
}
