/* Series colours, number formats and the geometry shared by the SVG charts */

export const seriesColor = (index: number) => `var(--chart-${Math.min(index, 3) + 1})`;

export type ChartSeries = { key: string; label: string; color?: string };

export const colorOf = (s: ChartSeries, i: number) => s.color ?? seriesColor(i);

/* "1.7L" (Indian grouping) or "175K" (international) */
export const formatCompact = (n: number) =>
  new Intl.NumberFormat(numberLocale(), { notation: "compact", maximumFractionDigits: 1 }).format(n);

/* A clean upper bound and four ticks: 0 … max */
export function niceScale(maxValue: number, ticks = 4) {
  if (!(maxValue > 0)) return { max: 1, step: 0.25, ticks: [0, 0.25, 0.5, 0.75, 1] };
  const raw = maxValue / ticks;
  const exp = 10 ** Math.floor(Math.log10(raw));
  const f = raw / exp;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp;
  const max = step * Math.ceil(maxValue / step);
  const out: number[] = [];
  for (let v = 0; v <= max + step / 2; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return { max, step, ticks: out };
}

/* A path for a column with a rounded top (4px) and a square base */
export function columnPath(x: number, y: number, w: number, h: number) {
  if (h <= 0) return "";
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export const AXIS_FONT = 11;
export const tickWidth = (labels: string[]) => Math.max(...labels.map(l => l.length), 1) * 6.5 + 10;

/* Every n-th x label so they don't collide */
export const labelEvery = (count: number, plotWidth: number, longest: number) =>
  Math.max(1, Math.ceil((count * (longest * 6.5 + 12)) / Math.max(plotWidth, 1)));
import { numberLocale } from "@/common/utils/format";
