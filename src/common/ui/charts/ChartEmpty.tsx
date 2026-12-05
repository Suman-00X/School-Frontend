import type { ReactNode } from "react";

export function ChartEmpty({ height, children }: { height: number; children?: ReactNode }) {
  return (
    <div className="chart-empty" style={{ height }}>
      {children ?? "No data for this range"}
    </div>
  );
}
