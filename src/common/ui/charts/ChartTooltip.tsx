import type { ReactNode } from "react";

type TooltipRow = { label: ReactNode; value: ReactNode; color?: string };

export function ChartTooltip({
  x,
  y,
  width,
  title,
  rows,
  note
}: {
  x: number;
  y: number;
  width: number;
  title: ReactNode;
  rows: TooltipRow[];
  note?: ReactNode;
}) {
  /* Flips to the left of the pointer near the right edge */
  const flip = x > width - 200;
  return (
    <div
      className="chart-tooltip"
      style={{ top: Math.max(0, y), ...(flip ? { right: width - x + 12 } : { left: x + 12 }) }}
      role="status"
    >
      <div className="chart-tooltip-title">{title}</div>
      {rows.map((r, i) => (
        <div key={i} className="chart-tooltip-row">
          {r.color && <span className="chart-tooltip-key" style={{ background: r.color }} />}
          <strong>{r.value}</strong>
          <span>{r.label}</span>
        </div>
      ))}
      {note && <div className="chart-tooltip-note">{note}</div>}
    </div>
  );
}
