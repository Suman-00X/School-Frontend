import { useApiGet, useListParams } from "@/common/hooks";
import {
  BarList,
  Card,
  ColumnChart,
  ErrorState,
  Legend,
  Page,
  StackedBar,
  StatTile,
  StatTiles,
  TextInput,
  seriesColor
} from "@/common/ui";
import { formatDate, monthLabel, formatNumber } from "@/common/utils/format";
import { priorityLabel, typeLabel } from "../../shared/api/helpdesk";
import "../../shared/components/helpdesk.css";
import { ChartCard, MiniTable } from "../components/ChartCard";
import { SUMMARY_PATH, type HelpdeskSummary } from "../api/reports";

const MONTH_SERIES = [
  { key: "raised", label: "Raised" },
  { key: "resolved", label: "Resolved" }
];

/* HD-05 · Dashboard (helpdesk managers and admins): what is open now; for tickets raised in the
   range (default the last 12 months) how many, how many were resolved and how satisfied raisers
   were, by month, category, type and priority. SLA disabled (D-89): the overdue, average reply
   and resolution tiles are gone. */
export default function DashboardPage() {
  const { params, setParam } = useListParams({ from: "", to: "" });
  const q = useApiGet<HelpdeskSummary>(SUMMARY_PATH, { from: params.from || undefined, to: params.to || undefined });
  const d = q.data;
  const loading = !d;
  const o = d?.open;
  const s = d?.satisfaction;

  const openSegments = o
    ? [
        { key: "open", label: "Open", value: o.open, color: seriesColor(0) },
        { key: "inProgress", label: "In progress", value: o.inProgress, color: seriesColor(1) },
        { key: "onHold", label: "On hold", value: o.onHold, color: seriesColor(2) },
        { key: "reopened", label: "Reopened", value: o.reopened, color: seriesColor(3) }
      ]
    : [];

  return (
    <Page>
      <div className="stack">
        <div className="filter-bar" style={{ padding: 0 }}>
          <TextInput
            label="Raised from"
            type="date"
            className="input-sm"
            value={params.from}
            max={params.to || undefined}
            onChange={e => setParam("from", e.target.value)}
          />
          <TextInput
            label="To"
            type="date"
            className="input-sm"
            value={params.to}
            min={params.from || undefined}
            onChange={e => setParam("to", e.target.value)}
          />
          <span className="small muted" style={{ alignSelf: "center" }}>
            {d
              ? `Tickets raised ${formatDate(d.range.from)} – ${formatDate(d.range.to)}; open is as of now`
              : "Loading…"}
          </span>
        </div>

        {q.error ? (
          <Card>
            <ErrorState error={q.error} onRetry={() => void q.refetch()} />
          </Card>
        ) : (
          <>
            <StatTiles>
              <StatTile
                loading={loading}
                label="Open now"
                value={o && formatNumber(o.total)}
                hint={
                  o && (o.unassigned ? `${o.unassigned} not assigned` : o.total ? "All assigned" : "Nothing waiting")
                }
                hintTone={o?.unassigned ? "warn" : undefined}
              />
              <StatTile
                loading={loading}
                label="Raised in range"
                value={d && formatNumber(d.volume.raised)}
                hint={d && `${d.volume.anonymous} anonymous`}
              />
              <StatTile
                loading={loading}
                label="Resolved in range"
                value={d && formatNumber(d.volume.resolved)}
                hint={d && `${d.volume.closed} closed · ${d.volume.withdrawn} withdrawn`}
              />
              <StatTile
                loading={loading}
                label="Satisfaction"
                value={s?.average !== null && s?.average !== undefined ? `${s.average} / 5` : "—"}
                hint={s && (s.ratings ? `${s.ratings} rating${s.ratings === 1 ? "" : "s"}` : "No ratings yet")}
                meter={s?.average ? s.average * 20 : null}
                meterTone={!s?.average ? "primary" : s.average >= 4 ? "success" : s.average >= 3 ? "warning" : "danger"}
              />
            </StatTiles>

            <div className="hd-dash-grid">
              <div className="span-2">
                <ChartCard
                  title="Tickets by month"
                  subtitle="Raised and resolved"
                  loading={loading}
                  legend={<Legend items={MONTH_SERIES.map((x, i) => ({ label: x.label, color: seriesColor(i) }))} />}
                  chart={
                    <ColumnChart
                      ariaLabel="Tickets raised and resolved by month"
                      series={MONTH_SERIES}
                      data={(d?.monthly ?? []).map(m => ({
                        label: monthLabel(m.month, "short"),
                        values: { raised: m.raised, resolved: m.resolved }
                      }))}
                      empty="No tickets in this range"
                    />
                  }
                  table={
                    <MiniTable
                      head={["Month", "Raised", "Resolved"]}
                      rows={(d?.monthly ?? []).map(m => [monthLabel(m.month, "short"), m.raised, m.resolved])}
                    />
                  }
                />
              </div>
              <ChartCard
                title="Open now by status"
                loading={loading}
                minHeight={120}
                chart={
                  o && o.total ? (
                    <StackedBar ariaLabel="Open tickets by status" segments={openSegments} />
                  ) : (
                    <p className="muted">Nothing open.</p>
                  )
                }
                table={<MiniTable head={["Status", "Tickets"]} rows={openSegments.map(x => [x.label, x.value])} />}
              />
              <ChartCard
                title="Satisfaction"
                subtitle="Raisers' ratings, 1 to 5 stars"
                loading={loading}
                minHeight={120}
                chart={
                  <BarList
                    ariaLabel="Ratings by number of stars"
                    items={[...(s?.distribution ?? [])].reverse().map(r => ({
                      key: String(r.stars),
                      label: `${r.stars} star${r.stars === 1 ? "" : "s"}`,
                      value: r.count
                    }))}
                    empty="No ratings yet"
                  />
                }
                table={
                  <MiniTable head={["Stars", "Ratings"]} rows={(s?.distribution ?? []).map(r => [r.stars, r.count])} />
                }
              />
              <ChartCard
                title="By category"
                subtitle="Raised in the range"
                loading={loading}
                chart={
                  <BarList
                    ariaLabel="Tickets raised by category"
                    items={(d?.byCategory ?? []).map(c => ({
                      key: c.categoryId,
                      label: c.name,
                      value: c.raised,
                      note: `${c.openNow} open now${c.averageRating ? ` · rated ${c.averageRating} / 5` : ""}`
                    }))}
                    empty="No categories"
                  />
                }
                table={
                  <MiniTable
                    head={["Category", "Raised", "Open now", "Rating"]}
                    rows={(d?.byCategory ?? []).map(c => [c.name, c.raised, c.openNow, c.averageRating ?? "—"])}
                  />
                }
              />
              <ChartCard
                title="By type and priority"
                subtitle="Raised in the range"
                loading={loading}
                chart={
                  <div className="stack">
                    <div className="section-title">Type</div>
                    <BarList
                      ariaLabel="Tickets raised by type"
                      items={(d?.byType ?? []).map(x => ({ key: x.key, label: typeLabel(x.key), value: x.raised }))}
                    />
                    <div className="section-title">Priority</div>
                    <BarList
                      ariaLabel="Tickets raised by priority"
                      items={(d?.byPriority ?? []).map(x => ({
                        key: x.key,
                        label: priorityLabel(x.key),
                        value: x.raised
                      }))}
                    />
                  </div>
                }
                table={
                  <MiniTable
                    head={["Type or priority", "Raised"]}
                    rows={[
                      ...(d?.byType ?? []).map(x => [typeLabel(x.key), x.raised]),
                      ...(d?.byPriority ?? []).map(x => [`${priorityLabel(x.key)} priority`, x.raised])
                    ]}
                  />
                }
              />
            </div>
          </>
        )}
      </div>
    </Page>
  );
}
