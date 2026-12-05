import type { ReactNode } from "react";

/* The top of a page whose name is already the active header tab: a one-line description and
   the page's actions, no title. Always the height of a button, with or without actions. */
export function PageIntro({
  children,
  actions,
  as: Tag = "p",
  tooltip = true
}: {
  children?: ReactNode;
  actions?: ReactNode;
  /* "div" where the description is laid out as a block rather than a paragraph */
  as?: "p" | "div";
  /* A plain-text description that gets cut off shows in full on hover */
  tooltip?: boolean;
}) {
  return (
    <div className="row-between" style={{ minHeight: 34, flexWrap: "nowrap" }}>
      <Tag
        className="muted"
        style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
        title={tooltip && typeof children === "string" ? children : undefined}
      >
        {children}
      </Tag>
      {actions && (
        <div className="row" style={{ flexShrink: 0 }}>
          {actions}
        </div>
      )}
    </div>
  );
}
