import { BarList, ColumnChart, Legend, LineChart, seriesColor, type ChartSeries } from "@/common/ui";
import { REMARK_KINDS, SEVERITIES, formatPoints, monthLabel, type BehaviourTrends, type MonthPoint } from "../api/behaviour";

/* Charts of the behaviour trends (AC-18 Trends, the student profile, PO-12), drawn with the
   shared chart kit. Kinds keep one series colour each. */

/* Fixed slots chosen to read with the kinds: appreciation green, note blue, concern amber,
   incident orange (seriesColor 2, 0, 3, 1) */
const KIND_SLOT = { APPRECIATION: 2, NOTE: 0, CONCERN: 3, INCIDENT: 1 } as const;
const KIND_SERIES: ChartSeries[] = REMARK_KINDS.map(k => ({ key: k.value, label: k.label, color: seriesColor(KIND_SLOT[k.value]) }));

const MONTH_YEAR = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const monthDate = (month: string) => new Date(`${month}-01T00:00:00`);

const wholeTick = (v: number) => (Number.isInteger(v) ? String(v) : "");

/* Entries per month, one column per kind */
export function MonthlyKindsChart({ monthly, height = 220 }: { monthly: MonthPoint[]; height?: number }) {
  return (
    <div className="stack-sm">
      <ColumnChart
        ariaLabel="Entries per month by kind"
        height={height}
        series={KIND_SERIES}
        formatTick={wholeTick}
        data={monthly.map(m => ({ label: monthLabel(m.month), values: m.counts, note: MONTH_YEAR.format(monthDate(m.month)) }))}
        empty="No entries in this range"
      />
      <Legend items={KIND_SERIES.map(s => ({ label: s.label, color: s.color! }))} />
    </div>
  );
}

/* A y range that holds every month's net points and zero, in whole steps of four */
const netDomain = (monthly: MonthPoint[]): [number, number] => {
  const values = monthly.map(m => m.net);
  let lo = Math.min(0, ...values);
  let hi = Math.max(0, ...values);
  if (lo === hi) hi = lo + 4;
  const step = Math.max(1, Math.ceil((hi - lo) / 4));
  lo = Math.floor(lo / step) * step;
  return [lo, lo + step * 4];
};

/* Net merit points per month (earned minus lost); one series, so the card title names it */
export function MonthlyPointsChart({ monthly, height = 200 }: { monthly: MonthPoint[]; height?: number }) {
  return (
    <LineChart
      ariaLabel="Net merit points per month"
      height={height}
      domain={netDomain(monthly)}
      series={[{ key: "net", label: "net points" }]}
      formatTick={wholeTick}
      formatValue={formatPoints}
      data={monthly.map(m => ({
        x: m.month,
        label: monthLabel(m.month),
        values: { net: m.net },
        note: `${MONTH_YEAR.format(monthDate(m.month))}: ${m.earned} earned, ${m.lost} lost`
      }))}
      empty="No points in this range"
    />
  );
}

/* Entries per category, most first */
export function CategoryBars({ trends }: { trends: BehaviourTrends }) {
  return (
    <BarList
      ariaLabel="Entries per category"
      items={trends.byCategory.map(c => ({
        key: c.categoryId,
        label: c.label,
        value: c.count,
        display: `${c.count} · ${formatPoints(c.net)} pts`,
        note: `${c.appreciations} appreciation, ${c.notes} notes, ${c.concerns} concerns, ${c.incidents} incidents`
      }))}
      empty="No entries in this range"
    />
  );
}

/* Concerns and incidents per severity, low to critical */
export function SeverityBars({ trends }: { trends: BehaviourTrends }) {
  const total = SEVERITIES.reduce((a, s) => a + trends.bySeverity[s.value], 0);
  return (
    <BarList
      ariaLabel="Concerns and incidents per severity"
      items={total ? SEVERITIES.map(s => ({ key: s.value, label: s.label, value: trends.bySeverity[s.value] })) : []}
      empty="No concerns or incidents in this range"
    />
  );
}
