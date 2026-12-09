/* Which tabs of a header row fit in `room` px (HeaderTabs): every one when they all fit; else the
   active tab plus as many of the first ones as fit beside it and a "More" button `more` px wide.
   Returns the indexes shown, in order; the rest go under More. No room measured (0): all. */
export function fitTabs(widths: number[], gap: number, more: number, room: number, active: number): number[] {
  const all = widths.map((_, i) => i);
  if (room <= 0) return all;
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, widths.length - 1);
  if (total <= room) return all;
  const budget = room - gap - more;
  const shown = new Set<number>();
  let used = 0;
  const add = (i: number) => {
    used += widths[i]! + (shown.size ? gap : 0);
    shown.add(i);
  };
  /* The active tab always stays in view */
  if (active >= 0 && active < widths.length) add(active);
  for (const i of all) {
    if (shown.has(i)) continue;
    if (used + (shown.size ? gap : 0) + widths[i]! > budget) break;
    add(i);
  }
  return [...shown].sort((a, b) => a - b);
}
