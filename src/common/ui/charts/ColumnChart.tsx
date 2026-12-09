import { formatNumber } from "@/common/utils/format";
import type { PointerEvent, ReactNode } from "react";
import { ChartEmpty } from "./ChartEmpty";
import { ChartTooltip } from "./ChartTooltip";
import { useActiveIndex, useWidth } from "./hooks";
import {
  AXIS_FONT,
  colorOf,
  columnPath,
  formatCompact,
  labelEvery,
  niceScale,
  tickWidth,
  type ChartSeries
} from "./scales";

export type ColumnDatum = { label: string; values: Record<string, number | null | undefined>; note?: ReactNode };

/* Columns over categories. Several series stand side by side in each category (2px apart). */
export function ColumnChart({
  data,
  series,
  height = 220,
  formatValue = v => formatNumber(v),
  formatTick = formatCompact,
  ariaLabel,
  empty
}: {
  data: ColumnDatum[];
  series: ChartSeries[];
  height?: number;
  formatValue?: (v: number) => string;
  formatTick?: (v: number) => string;
  ariaLabel: string;
  empty?: ReactNode;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const { active, setActive, onKeyDown } = useActiveIndex(data.length);
  const max = Math.max(0, ...data.flatMap(d => series.map(s => d.values[s.key] ?? 0)));
  const scale = niceScale(max);
  const tickLabels = scale.ticks.map(formatTick);
  const left = tickWidth(tickLabels);
  const top = 8;
  const bottom = 24;
  const plotW = Math.max(0, width - left - 4);
  const plotH = height - top - bottom;
  const band = data.length ? plotW / data.length : 0;
  const barW = Math.max(2, Math.min(24, (band * 0.7 - (series.length - 1) * 2) / series.length));
  const groupW = barW * series.length + (series.length - 1) * 2;
  const y = (v: number) => top + plotH - (v / scale.max) * plotH;
  const every = labelEvery(data.length, plotW, Math.max(...data.map(d => d.label.length), 1));

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - rect.left - left) / band);
    setActive(i >= 0 && i < data.length ? i : null);
  };

  if (!data.length) return <ChartEmpty height={height}>{empty}</ChartEmpty>;
  const hovered = active !== null ? data[active] : null;

  return (
    <div
      ref={ref}
      className={`chart${active !== null ? " is-hovering" : ""}`}
      style={{ height }}
      tabIndex={0}
      role="img"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
    >
      {width > 0 && (
        <svg width={width} height={height} onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
          {scale.ticks.map((t, i) => (
            <g key={t}>
              <line
                className={t === 0 ? "chart-baseline" : "chart-grid"}
                x1={left}
                x2={left + plotW}
                y1={Math.round(y(t)) + 0.5}
                y2={Math.round(y(t)) + 0.5}
              />
              <text className="chart-tick" x={left - 8} y={y(t)} dy="0.32em" textAnchor="end">
                {tickLabels[i]}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const x0 = left + i * band;
            const gx = x0 + (band - groupW) / 2;
            return (
              <g key={d.label + i}>
                <rect
                  className={`chart-band${active === i ? " is-active" : ""}`}
                  x={x0}
                  y={top}
                  width={band}
                  height={plotH}
                />
                {series.map((s, si) => {
                  const v = d.values[s.key] ?? 0;
                  const h = y(0) - y(v);
                  return (
                    <path
                      key={s.key}
                      className={`chart-bar${active === i ? " is-active" : ""}`}
                      d={columnPath(gx + si * (barW + 2), y(v), barW, h)}
                      fill={colorOf(s, si)}
                    />
                  );
                })}
                {i % every === 0 && (
                  <text
                    className="chart-tick"
                    x={x0 + band / 2}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize={AXIS_FONT}
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hovered && active !== null && (
        <ChartTooltip
          x={left + active * band + band / 2}
          y={top}
          width={width}
          title={hovered.label}
          note={hovered.note}
          rows={series.map((s, si) => ({
            label: s.label,
            value: hovered.values[s.key] == null ? "—" : formatValue(hovered.values[s.key]!),
            color: colorOf(s, si)
          }))}
        />
      )}
    </div>
  );
}
