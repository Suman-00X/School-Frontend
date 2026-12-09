import { formatNumber } from "@/common/utils/format";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChartEmpty } from "./ChartEmpty";
import { seriesColor } from "./scales";

export type BarListItem = {
  key: string;
  label: string;
  value: number | null;
  /* Shown in place of the formatted value at the tip */
  display?: ReactNode;
  /* Extra line in the tooltip */
  note?: ReactNode;
  to?: string;
  color?: string;
};

/* Horizontal bars: the label on the left, the value at the bar's tip. A `mark` draws a dashed
   reference line (a threshold). One series, so no legend: the card title names it. */
export function BarList({
  items,
  max,
  mark,
  formatValue = v => formatNumber(v),
  color = seriesColor(0),
  ariaLabel,
  empty
}: {
  items: BarListItem[];
  max?: number;
  mark?: { value: number; label: string };
  formatValue?: (v: number) => string;
  color?: string;
  ariaLabel: string;
  empty?: ReactNode;
}) {
  const [hover, setHover] = useState<string | null>(null);
  if (!items.length) return <ChartEmpty height={120}>{empty}</ChartEmpty>;
  const top = max ?? Math.max(1, ...items.map(i => i.value ?? 0));
  return (
    <div className="hbars" role="list" aria-label={ariaLabel}>
      {items.map(it => {
        const body = (
          <>
            <span className="hbar-label" title={it.label}>
              {it.label}
            </span>
            <span className="hbar-track">
              {/* The fill's share of the track leaves room for the value at its tip */}
              <span
                className="hbar-fill"
                style={{
                  width: it.value ? `calc((100% - 64px) * ${(it.value ?? 0) / top})` : 0,
                  background: it.color ?? color
                }}
              />
              <span className="hbar-value">{it.display ?? (it.value === null ? "—" : formatValue(it.value))}</span>
              {mark && (
                <span
                  className="hbar-mark"
                  style={{ left: `calc((100% - 64px) * ${Math.min(1, mark.value / top)})` }}
                  title={mark.label}
                />
              )}
            </span>
            {hover === it.key && it.note && (
              <div className="chart-tooltip" style={{ top: "100%", left: "30%" }} role="status">
                <div className="chart-tooltip-title">{it.label}</div>
                <div className="chart-tooltip-note">{it.note}</div>
              </div>
            )}
          </>
        );
        const handlers = {
          onPointerEnter: () => setHover(it.key),
          onPointerLeave: () => setHover(h => (h === it.key ? null : h)),
          onFocus: () => setHover(it.key),
          onBlur: () => setHover(h => (h === it.key ? null : h))
        };
        return it.to ? (
          <Link key={it.key} to={it.to} className="hbar" role="listitem" {...handlers}>
            {body}
          </Link>
        ) : (
          <div key={it.key} className="hbar" role="listitem" tabIndex={it.note ? 0 : undefined} {...handlers}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
