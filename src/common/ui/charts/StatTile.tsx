import type { ReactNode } from "react";

export type StatTone = "primary" | "success" | "warning" | "danger";

/* A KPI tile. Every state has the same lines, so a row of tiles never changes height:
   label · value · hint, plus a meter (0-100) when `meter` is passed (even null). */
export function StatTile({
  label,
  value,
  hint,
  hintTone,
  meter,
  meterTone = "primary",
  loading,
  title
}: {
  label: ReactNode;
  value?: ReactNode;
  hint?: ReactNode;
  hintTone?: "good" | "bad" | "warn";
  meter?: number | null;
  meterTone?: StatTone;
  loading?: boolean;
  title?: string;
}) {
  return (
    <div className="stat-tile" title={title}>
      <div className="stat-tile-label">{label}</div>
      <div className="stat-tile-value">{loading ? <span className="skeleton" style={{ width: "45%" }} /> : value}</div>
      <div className={`stat-tile-hint${hintTone && !loading ? ` is-${hintTone}` : ""}`}>
        {loading ? <span className="skeleton" style={{ width: "70%" }} /> : hint}
      </div>
      {meter !== undefined && (
        <div
          className={`meter tone-${meterTone}`}
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={meter ?? undefined}
        >
          <div
            className="meter-fill"
            style={{ width: `${loading || meter === null ? 0 : Math.max(0, Math.min(100, meter))}%` }}
          />
        </div>
      )}
    </div>
  );
}

/* A row of tiles that wraps (auto-fit, ≥170px each) */
export function StatTiles({ children }: { children: ReactNode }) {
  return <div className="stat-tiles">{children}</div>;
}
