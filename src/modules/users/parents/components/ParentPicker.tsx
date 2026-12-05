import { Check } from "lucide-react";
import { useServerSearch } from "@/common/hooks";
import { Button, DataTable, EmptyState, ErrorState, PersonCell, SearchInput, SkeletonBlock } from "@/common/ui";
import { fullName } from "@/common/utils/format";
import { PARENTS_PATH, type Parent } from "../api/parents";

const SHOWN = 20;
/* The result box has one height whatever the search finds, so typing or picking never moves
   what comes after the picker (or resizes a centred dialog) */
const RESULTS_HEIGHT = 280;

/* Pick an existing parent by name, email, phone or code, searched on the server as the person
   types (the first 20 matches, by name). The chosen parent is named in a line above the search
   and ticked in the list; the picker keeps its shape either way. */
export function ParentPicker({
  value,
  onChange,
  exclude = []
}: {
  /* Only what the chosen card shows, so a parent taken from a sibling's links fits too */
  value: Pick<Parent, "id" | "parentCode" | "user"> | null;
  onChange: (parent: Parent | null) => void;
  /* Parent ids that can't be picked (already linked or already on the form) */
  exclude?: string[];
}) {
  const all = useServerSearch<Parent>(PARENTS_PATH, { query: { sort: "name" }, limit: SHOWN, idOf: p => p.id });
  const search = all.search;
  const matches = all.matches.filter(p => !exclude.includes(p.id));
  return (
    <div className="stack-sm">
      <div className="row-between" style={{ minHeight: 30, flexWrap: "nowrap" }}>
        <div
          className="small"
          style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
        >
          {value ? (
            <>
              Chosen: <strong>{fullName(value.user)}</strong>{" "}
              <span className="muted">{[value.parentCode, value.user.email].filter(Boolean).join(" · ")}</span>
            </>
          ) : (
            <span className="muted">No parent chosen yet: pick one from the list.</span>
          )}
        </div>
        <Button
          size="sm"
          variant="ghost"
          style={{ visibility: value ? undefined : "hidden" }}
          onClick={() => onChange(null)}
        >
          Clear
        </Button>
      </div>
      <SearchInput
        autoFocus={!value}
        placeholder="Search by name, email, phone or parent code"
        value={search}
        onChange={e => all.setSearch(e.target.value)}
      />
      <div style={{ height: RESULTS_HEIGHT, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
        {all.isLoading ? (
          <div style={{ padding: 14 }}>
            <SkeletonBlock lines={4} />
          </div>
        ) : all.error ? (
          <ErrorState error={all.error} onRetry={() => void all.refetch()} />
        ) : (
          <DataTable
            rows={matches}
            rowKey={p => p.id}
            onRowClick={p => onChange(p)}
            columns={[
              {
                key: "chosen",
                header: "",
                width: 36,
                render: p =>
                  p.id === value?.id ? (
                    <Check size={16} aria-label="Chosen" style={{ color: "var(--primary)" }} />
                  ) : null
              },
              {
                key: "name",
                primary: true,
                header: "Parent",
                render: p => <PersonCell name={fullName(p.user)} sub={p.user.email} />
              },
              { key: "phone", header: "Phone", render: p => p.user.phone ?? <span className="muted">—</span> },
              { key: "parentCode", header: "Code", render: p => <span className="mono">{p.parentCode}</span> }
            ]}
            empty={<EmptyState title={search ? "No parent matches this search" : "No parents yet"} />}
          />
        )}
      </div>
      {/* A reserved line for the notes about what can be searched */}
      <div className="small muted" style={{ minHeight: 17 }}>
        {all.total > all.matches.length &&
          `Showing the first ${all.matches.length} of ${all.total}. Type more of a name, email, phone or code to narrow it down.`}
      </div>
    </div>
  );
}
