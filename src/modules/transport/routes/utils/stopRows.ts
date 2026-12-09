import { formatClock, hhmm } from "@/common/utils/format";
import type { RouteStop, StopInput } from "../api/routes";

/* One row of the editor. `key` is local (new rows have no id yet). */
export type StopRow = {
  key: string;
  id?: string;
  name: string;
  pickupTime: string;
  dropTime: string;
  landmark: string;
  monthlyFee: string;
  /* "": the stop's own fee */
  feeSlabId: string;
  assignedCount: number;
};

let seq = 0;
const newKey = () => `new-${++seq}`;

export const blankStop = (): StopRow => ({
  key: newKey(),
  name: "",
  pickupTime: "",
  dropTime: "",
  landmark: "",
  monthlyFee: "",
  feeSlabId: "",
  assignedCount: 0
});

export const stopRowsFrom = (stops: (RouteStop & { assignedCount?: number })[]): StopRow[] =>
  [...stops]
    .sort((a, b) => a.sequence - b.sequence)
    .map(s => ({
      key: s.id,
      id: s.id,
      name: s.name,
      pickupTime: hhmm(s.pickupTime),
      dropTime: hhmm(s.dropTime),
      landmark: s.landmark ?? "",
      monthlyFee: s.monthlyFee ? String(s.monthlyFee) : "",
      feeSlabId: s.feeSlabId ?? "",
      assignedCount: s.assignedCount ?? 0
    }));

/* The list as the API takes it: in the order shown (sequence left out, so the server numbers them) */
export const stopsBody = (rows: StopRow[]): StopInput[] =>
  rows.map(r => {
    const s: StopInput = {
      name: r.name.trim().replace(/\s+/g, " "),
      monthlyFee: r.monthlyFee.trim() ? Number(r.monthlyFee) : 0,
      feeSlabId: r.feeSlabId || null
    };
    if (r.id) s.id = r.id;
    if (r.pickupTime) s.pickupTime = r.pickupTime;
    if (r.dropTime) s.dropTime = r.dropTime;
    if (r.landmark.trim()) s.landmark = r.landmark.trim();
    return s;
  });

/* Client checks, keyed like the server's details ("stops.2.name"); "stops" for the list itself */
export function validateStops(rows: StopRow[]): Record<string, string> {
  const e: Record<string, string> = {};
  if (!rows.length) e.stops = "Add at least one stop";
  const seen = new Map<string, number>();
  rows.forEach((r, i) => {
    const name = r.name.trim().replace(/\s+/g, " ").toLowerCase();
    if (!name) e[`stops.${i}.name`] = "Name the stop";
    else if (seen.has(name)) e[`stops.${i}.name`] = `Same name as stop ${seen.get(name)! + 1}`;
    else seen.set(name, i);
    if (r.monthlyFee.trim()) {
      const fee = Number(r.monthlyFee);
      if (!Number.isFinite(fee) || fee < 0) e[`stops.${i}.monthlyFee`] = "0 or more";
      else if (Math.round(fee * 100) !== fee * 100) e[`stops.${i}.monthlyFee`] = "At most 2 decimals";
    }
  });
  Object.assign(e, stopTimeProblems(rows));
  return e;
}

/* Same rule as the server: pickups never go back along the stop order; drops may run either
   way (back down the route, or round it again) but keep to one direction */
export function stopTimeProblems(rows: Pick<StopRow, "pickupTime" | "dropTime">[]): Record<string, string> {
  const e: Record<string, string> = {};
  let pickup: { time: string; i: number } | null = null;
  rows.forEach((r, i) => {
    if (!r.pickupTime) return;
    if (pickup && r.pickupTime < pickup.time)
      e[`stops.${i}.pickupTime`] = `Before stop ${pickup.i + 1} (${formatClock(pickup.time)})`;
    pickup = { time: r.pickupTime, i };
  });
  let direction = 0;
  let drop: { time: string; i: number } | null = null;
  rows.forEach((r, i) => {
    if (!r.dropTime) return;
    if (drop) {
      const step = Math.sign(r.dropTime.localeCompare(drop.time));
      if (step && direction && step !== direction) {
        e[`stops.${i}.dropTime`] =
          `${direction > 0 ? "Before" : "After"} stop ${drop.i + 1} (${formatClock(drop.time)}): keep drops in one direction`;
        return;
      }
      direction ||= step;
    }
    drop = { time: r.dropTime, i };
  });
  return e;
}
