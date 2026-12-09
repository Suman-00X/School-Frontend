import type { CSSProperties, ReactNode } from "react";

/* Something with a short explanation beside it: what an abbreviation or an icon stands for,
   why a button is off, when something happened. The explanation shows as a tooltip on hover and
   is also in the page for screen readers (AUD-161): a title attribute alone is not read on touch
   screens and rarely by screen readers. No text: the children as they are. */
export function Explained({
  text,
  children,
  className,
  style
}: {
  text: string | null | undefined;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  if (!text) {
    return className || style ? (
      <span className={className} style={style}>
        {children}
      </span>
    ) : (
      <>{children}</>
    );
  }
  return (
    <span className={className} style={style} title={text}>
      {children}
      <span className="sr-only"> ({text.replace(/\s*\n\s*/g, "; ")})</span>
    </span>
  );
}
