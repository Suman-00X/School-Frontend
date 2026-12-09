import type { ReactNode } from "react";

/* The top of a page whose name is already the active header tab: a one-line description and
   the page's actions, no title. Always the height of a button, with or without actions. On a
   phone the description wraps instead of being cut off, and the actions go under it if needed. */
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
    <div className="page-intro">
      <Tag className="muted page-intro-text" title={tooltip && typeof children === "string" ? children : undefined}>
        {children}
      </Tag>
      {actions && <div className="row page-intro-actions">{actions}</div>}
    </div>
  );
}
