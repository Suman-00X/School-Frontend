import type { ReactNode } from "react";

export function Legend({
  items
}: {
  items: { label: ReactNode; color: string; shape?: "rect" | "line"; value?: ReactNode }[];
}) {
  return (
    <div className="chart-legend">
      {items.map((it, i) => (
        <span key={i} className="chart-legend-item">
          <span
            className={`chart-legend-swatch${it.shape === "line" ? " is-line" : ""}`}
            style={{ background: it.color }}
          />
          {it.label}
          {it.value !== undefined && <span className="chart-legend-value">{it.value}</span>}
        </span>
      ))}
    </div>
  );
}
