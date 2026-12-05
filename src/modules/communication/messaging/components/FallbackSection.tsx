import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight, X } from "lucide-react";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Alert, Button, Card, Select, useToast } from "@/common/ui";
import { CHANNEL_META, OUTBOUND_CHANNELS, type OutboundChannel } from "../../shared/utils/channels";
import {
  MESSAGING_PATH,
  ROUTABLE_META,
  ROUTABLE_TYPES,
  updateMessagingSettings,
  type MessagingSettings,
  type RoutableType
} from "../api/messaging";

type Routes = Partial<Record<RoutableType, OutboundChannel[]>>;

const same = (a: OutboundChannel[] = [], b: OutboundChannel[] = []) =>
  a.length === b.length && a.every((c, i) => c === b[i]);

/* One alert or message type: its channels in order, moved with up/down, added from a dropdown */
function OrderRow({
  type,
  order,
  editable,
  onChange
}: {
  type: RoutableType;
  order: OutboundChannel[];
  editable: boolean;
  onChange: (next: OutboundChannel[]) => void;
}) {
  const left = OUTBOUND_CHANNELS.filter(c => !order.includes(c));
  const move = (i: number, by: -1 | 1) => {
    const next = [...order];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  const meta = ROUTABLE_META[type];
  return (
    <div
      className="row-between"
      style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", alignItems: "center", gap: 16 }}
    >
      <div style={{ minWidth: 200, flex: "1 1 200px" }}>
        <div>{meta.label}</div>
        <div className="small muted">{meta.hint}</div>
      </div>
      <div
        className="row"
        style={{ gap: 6, flex: "2 1 360px", justifyContent: "flex-end" }}
        role="list"
        aria-label={`${meta.label}: channels in order`}
      >
        {order.length === 0 && <span className="small muted">No order: the usual channels, all at once</span>}
        {order.map((c, i) => {
          const Icon = CHANNEL_META[c].icon;
          return (
            <span key={c} className="row" style={{ gap: 4 }} role="listitem">
              {i > 0 && <ChevronRight size={14} className="muted" aria-label="then" />}
              <span className="badge" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <span className="small muted">{i + 1}.</span>
                <Icon size={14} />
                {CHANNEL_META[c].label}
                {editable && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<ArrowUp />}
                      disabled={i === 0}
                      aria-label={`Move ${CHANNEL_META[c].label} earlier`}
                      onClick={() => move(i, -1)}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<ArrowDown />}
                      disabled={i === order.length - 1}
                      aria-label={`Move ${CHANNEL_META[c].label} later`}
                      onClick={() => move(i, 1)}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X />}
                      aria-label={`Remove ${CHANNEL_META[c].label}`}
                      onClick={() => onChange(order.filter(x => x !== c))}
                    />
                  </>
                )}
              </span>
            </span>
          );
        })}
        {editable && left.length > 0 && (
          <Select
            aria-label={`Add a channel to ${meta.label}`}
            placeholder="Add channel"
            searchable={false}
            options={left.map(c => ({ value: c, label: CHANNEL_META[c].label }))}
            value=""
            onChange={e => e.target.value && onChange([...order, e.target.value as OutboundChannel])}
            style={{ width: 150 }}
          />
        )}
      </div>
    </div>
  );
}

/* Fallback order per alert type (AUD-033): the first channel is tried, then the next when one is
   skipped (no consent, no number, not registered, limit) or fails. Saved together. */
export function FallbackSection({ settings }: { settings: MessagingSettings }) {
  const { can } = useAuth();
  const toast = useToast();
  const editable = can("communication.messaging.manage");
  const types = settings.routableTypes?.length ? settings.routableTypes : [...ROUTABLE_TYPES];
  const [routes, setRoutes] = useState<Routes>(settings.routes ?? {});
  const [error, setError] = useState<string | null>(null);
  const save = useApiMutation(updateMessagingSettings, { invalidate: [MESSAGING_PATH] });

  const changes: Routes = {};
  for (const type of types) if (!same(routes[type], settings.routes?.[type])) changes[type] = routes[type] ?? [];
  const dirty = Object.keys(changes).length > 0;

  const submit = () => {
    setError(null);
    save.mutate(
      { routes: changes },
      {
        onSuccess: res => toast.success(res.message),
        onError: err => setError(isApiError(err) ? err.message : String(err))
      }
    );
  };

  return (
    <div className="stack">
      <Alert tone="info">
        An alert goes by the first channel; the next is tried when one is skipped (no consent or opt-in, no number,
        template not registered, monthly limit) or reported failed. For announcements and staff messages the order only
        orders the channels the sender picked. Every message is in the app inbox as well.
      </Alert>
      <Card
        flush
        title="Fallback order"
        subtitle="e.g. WhatsApp, then SMS, then email"
        footer={
          editable && (
            <div className="row-between" style={{ width: "100%" }}>
              <span className="field-error small">{error}</span>
              <div className="row">
                <Button disabled={!dirty || save.isPending} onClick={() => setRoutes(settings.routes ?? {})}>
                  Undo changes
                </Button>
                <Button variant="primary" disabled={!dirty} loading={save.isPending} onClick={submit}>
                  Save order
                </Button>
              </div>
            </div>
          )
        }
      >
        <div>
          {types.map(type => (
            <OrderRow
              key={type}
              type={type}
              order={routes[type] ?? []}
              editable={editable}
              onChange={next => setRoutes(r => ({ ...r, [type]: next }))}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
