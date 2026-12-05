import { Alert, Card, DataTable, ErrorState, StatTile, StatTiles, type Column } from "@/common/ui";
import { CHANNEL_META, OUTBOUND_CHANNELS, type OutboundChannel } from "../../shared/utils/channels";
import { useMessagingUsage, type MessagingUsage } from "../api/messaging";

/* From this share of a limit the tile warns */
const NEAR = 0.8;

const count = (n: number) => n.toLocaleString();
const monthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
};

type Row = MessagingUsage["months"][number];

/* Messages sent per channel and month, against the monthly limits the platform owner sets
   (AUD-033). Past a limit nothing more goes on that channel that month; sign-in codes always go. */
export function UsageSection() {
  const usage = useMessagingUsage(6);
  if (usage.error) return <ErrorState error={usage.error} onRetry={() => void usage.refetch()} />;
  const u = usage.data;
  const now = u?.months.find(m => m.month === u.currentMonth)?.channels;

  const state = (c: OutboundChannel) => {
    const limit = u?.limits[c] ?? null;
    const used = now?.[c] ?? 0;
    if (limit === null) return { limit, used, share: null, tone: "primary" as const };
    const share = limit > 0 ? used / limit : 1;
    return { limit, used, share, tone: share >= 1 ? ("danger" as const) : share >= NEAR ? ("warning" as const) : ("primary" as const) };
  };
  const reached = OUTBOUND_CHANNELS.filter(c => state(c).tone === "danger");
  const near = OUTBOUND_CHANNELS.filter(c => state(c).tone === "warning");

  const columns: Column<Row>[] = [
    { key: "month", header: "Month", primary: true, render: r => (r.month === u?.currentMonth ? <strong>{monthLabel(r.month)} (so far)</strong> : monthLabel(r.month)) },
    ...OUTBOUND_CHANNELS.map(c => ({ key: c, header: CHANNEL_META[c].label, align: "right" as const, render: (r: Row) => count(r.channels[c] ?? 0) }))
  ];

  return (
    <div className="stack">
      {reached.length > 0 && (
        <Alert tone="danger" title={`Monthly limit reached: ${reached.map(c => CHANNEL_META[c].label).join(", ")}`}>
          Nothing more goes by {reached.length === 1 ? "this channel" : "these channels"} this month (deliveries are marked skipped and the
          fallback order tries the next channel). Sign-in codes still go. Ask the platform owner to raise the limit.
        </Alert>
      )}
      {reached.length === 0 && near.length > 0 && (
        <Alert tone="warning" title={`Close to the monthly limit: ${near.map(c => CHANNEL_META[c].label).join(", ")}`}>
          Past the limit, nothing more goes by that channel until next month.
        </Alert>
      )}
      <StatTiles>
        {OUTBOUND_CHANNELS.map(c => {
          const s = state(c);
          return (
            <StatTile
              key={c}
              loading={!u}
              label={`${CHANNEL_META[c].label} this month`}
              value={count(s.used)}
              hint={s.limit === null ? "No limit" : `of ${count(s.limit)} (${Math.round((s.share ?? 0) * 100)}%)`}
              hintTone={s.tone === "danger" ? "bad" : s.tone === "warning" ? "warn" : undefined}
              meter={s.limit === null ? null : Math.round((s.share ?? 0) * 100)}
              meterTone={s.tone}
            />
          );
        })}
      </StatTiles>
      <Card flush title="Messages per month" subtitle="Messages counted against the limits, sign-in codes included">
        <DataTable rows={u?.months} rowKey={r => r.month} loading={usage.isLoading} columns={columns} />
      </Card>
    </div>
  );
}
