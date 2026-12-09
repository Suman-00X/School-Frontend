import { formatNumber } from "@/common/utils/format";
import { useId, type PointerEvent, type ReactNode } from "react";
import { ChartEmpty } from "./ChartEmpty";
import { ChartTooltip } from "./ChartTooltip";
import { useActiveIndex, useWidth } from "./hooks";
import { colorOf, formatCompact, niceScale, tickWidth, type ChartSeries } from "./scales";

export type LineDatum = {
  x: string;
  label: string;
  values: Record<string, number | null | undefined>;
  note?: ReactNode;
};

/* A line per series over an ordered x axis, with a crosshair that snaps to the nearest point
   and one tooltip listing every series there. `area` adds a light wash under the first series. */
export function LineChart({
  data,
  series,
  height = 220,
  domain,
  area,
  formatValue = v => formatNumber(v),
  formatTick = formatCompact,
  ariaLabel,
  empty
}: {
  data: LineDatum[];
  series: ChartSeries[];
  height?: number;
  /* Fixed y range, e.g. [0, 100] for percentages; default 0 … a clean max */
  domain?: [number, number];
  area?: boolean;
  formatValue?: (v: number) => string;
  formatTick?: (v: number) => string;
  ariaLabel: string;
  empty?: ReactNode;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const gradientId = useId();
  const { active, setActive, onKeyDown } = useActiveIndex(data.length);
  const max = Math.max(0, ...data.flatMap(d => series.map(s => d.values[s.key] ?? 0)));
  const scale = domain
    ? {
        min: domain[0],
        max: domain[1],
        ticks: Array.from({ length: 5 }, (_, i) => domain[0] + ((domain[1] - domain[0]) * i) / 4)
      }
    : { min: 0, ...niceScale(max) };
  const tickLabels = scale.ticks.map(formatTick);
  const left = tickWidth(tickLabels);
  const top = 8;
  const bottom = 24;
  const right = 8;
  const plotW = Math.max(0, width - left - right);
  const plotH = height - top - bottom;
  const x = (i: number) => left + (data.length <= 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v: number) => top + plotH - ((v - scale.min) / (scale.max - scale.min || 1)) * plotH;

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!data.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left - left;
    const i = data.length <= 1 ? 0 : Math.round((px / Math.max(plotW, 1)) * (data.length - 1));
    setActive(Math.max(0, Math.min(data.length - 1, i)));
  };

  if (!data.length) return <ChartEmpty height={height}>{empty}</ChartEmpty>;

  /* Ticks along x: about one per 90px, always the first and last */
  const xTicks = (() => {
    const n = Math.max(2, Math.floor(plotW / 90));
    const step = Math.max(1, Math.ceil((data.length - 1) / (n - 1)));
    const out: number[] = [];
    for (let i = 0; i < data.length; i += step) out.push(i);
    if (out[out.length - 1] !== data.length - 1) {
      if (out.length > 1 && data.length - 1 - out[out.length - 1]! < step / 2) out.pop();
      out.push(data.length - 1);
    }
    return out;
  })();

  const pathOf = (key: string) => {
    let d = "";
    let open = false;
    data.forEach((p, i) => {
      const v = p.values[key];
      if (v === null || v === undefined) {
        open = false;
        return;
      }
      d += `${open ? "L" : "M"}${x(i)},${y(v)}`;
      open = true;
    });
    return d;
  };

  const areaOf = (key: string) => {
    const pts = data.map((p, i) => ({ i, v: p.values[key] })).filter(p => p.v !== null && p.v !== undefined) as {
      i: number;
      v: number;
    }[];
    if (pts.length < 2) return "";
    return `M${x(pts[0]!.i)},${y(scale.min)}${pts.map(p => `L${x(p.i)},${y(p.v)}`).join("")}L${x(pts[pts.length - 1]!.i)},${y(scale.min)}Z`;
  };

  const hovered = active !== null ? data[active] : null;
  const last = data.length - 1;

  return (
    <div
      ref={ref}
      className="chart"
      style={{ height }}
      tabIndex={0}
      role="img"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
    >
      {width > 0 && (
        <svg width={width} height={height} onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={series[0] ? colorOf(series[0], 0) : "transparent"} stopOpacity="0.16" />
              <stop offset="1" stopColor={series[0] ? colorOf(series[0], 0) : "transparent"} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {scale.ticks.map((t, i) => (
            <g key={t}>
              <line
                className={i === 0 ? "chart-baseline" : "chart-grid"}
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
          {xTicks.map(i => (
            <text
              key={i}
              className="chart-tick"
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 && data.length > 1 ? "start" : i === last && data.length > 1 ? "end" : "middle"}
            >
              {data[i]!.label}
            </text>
          ))}
          {area && series[0] && <path d={areaOf(series[0].key)} fill={`url(#${CSS.escape(gradientId)})`} />}
          {series.map((s, si) => (
            <path
              key={s.key}
              d={pathOf(s.key)}
              fill="none"
              stroke={colorOf(s, si)}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {/* End dots carry the latest value's position */}
          {series.map((s, si) => {
            const v = data[last]!.values[s.key];
            return v === null || v === undefined ? null : (
              <circle key={s.key} className="chart-dot" cx={x(last)} cy={y(v)} r={4} fill={colorOf(s, si)} />
            );
          })}
          {hovered && active !== null && (
            <>
              <line
                className="chart-crosshair"
                x1={Math.round(x(active)) + 0.5}
                x2={Math.round(x(active)) + 0.5}
                y1={top}
                y2={top + plotH}
              />
              {series.map((s, si) => {
                const v = hovered.values[s.key];
                return v === null || v === undefined ? null : (
                  <circle key={s.key} className="chart-dot" cx={x(active)} cy={y(v)} r={4} fill={colorOf(s, si)} />
                );
              })}
            </>
          )}
        </svg>
      )}
      {hovered && active !== null && (
        <ChartTooltip
          x={x(active)}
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
