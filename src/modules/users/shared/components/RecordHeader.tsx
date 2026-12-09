import type { ReactNode } from "react";
import { Avatar, Card } from "@/common/ui";

/* The header card of a person's page: avatar, name (also the drill-in header's title), key
   facts (codes, role, status; they wrap when they don't fit), contact line and the record's
   actions. Loading keeps the same lines, so the card doesn't jump when the record arrives. */
export function RecordHeader({
  name,
  photo,
  facts,
  contact,
  actions,
  loading
}: {
  name: string;
  photo?: string | null;
  facts?: ReactNode;
  contact?: ReactNode;
  actions?: ReactNode;
  loading?: boolean;
}) {
  return (
    <Card>
      <div className="row-between" style={{ alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div className="row" style={{ gap: 16, flexWrap: "nowrap", minWidth: 0, flex: 1 }}>
          <Avatar name={loading ? "" : name} src={photo} size="lg" />
          <div className="stack-sm" style={{ minWidth: 0, gap: 6 }}>
            {/* The name here too: the header's title is far from the facts and actions (U3) */}
            <div style={{ fontSize: 17, fontWeight: 650, minHeight: 24, overflowWrap: "anywhere" }}>
              {loading ? <InlineSkeleton width={200} height={18} /> : name}
            </div>
            {/* The chips wrap rather than being cut off */}
            <div className="row" style={{ gap: 8, minHeight: 22 }}>
              {loading ? <InlineSkeleton width={180} /> : facts}
            </div>
            <div
              className="row small muted"
              style={{ gap: 14, minHeight: 20, flexWrap: "nowrap", overflow: "hidden", whiteSpace: "nowrap" }}
            >
              {loading ? <InlineSkeleton width={240} /> : contact}
            </div>
          </div>
        </div>
        {/* Actions depend on permissions only, so they are present while the record loads */}
        {actions && <div className="row">{actions}</div>}
      </div>
    </Card>
  );
}

/* A grey bar that sits in a line of text */
export function InlineSkeleton({ width, height = 14 }: { width: number | string; height?: number }) {
  return <span className="skeleton" style={{ display: "inline-block", width, height, verticalAlign: "middle" }} />;
}

/* The drill-in header title for a record: a fixed width, so the header's tabs don't move when
   the name arrives (or between people); long names are cut with an ellipsis. */
export function DrillName({ name }: { name?: string }) {
  return (
    <span
      title={name}
      style={{
        display: "inline-block",
        width: "min(240px, 40vw)",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        verticalAlign: "bottom"
      }}
    >
      {name || <InlineSkeleton width={140} height={16} />}
    </span>
  );
}
