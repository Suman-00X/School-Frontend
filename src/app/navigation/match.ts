import type { NavModule, NavTab } from "./types";

export const tabTarget = (tab: NavTab, can: (key: string) => boolean) =>
  tab.opens?.find(o => can(o.permission))?.to ?? tab.to;

/* How well a path matches a tab (length of the matching prefix, -1 for none); the longest wins */
export function tabMatches(tab: NavTab, pathname: string): number {
  let best = -1;
  for (const p of [tab.to, ...(tab.match ?? [])]) {
    const nested = p !== tab.to || !tab.end;
    if (pathname === p || (nested && p !== "/" && pathname.startsWith(p + "/"))) best = Math.max(best, p.length);
  }
  return best;
}

export function activeLocation(pathname: string, visible: NavModule[]) {
  let found: { module: NavModule; tab: NavTab; score: number } | null = null;
  for (const module of visible)
    for (const tab of module.tabs) {
      const score = tabMatches(tab, pathname);
      if (score >= 0 && (!found || score > found.score)) found = { module, tab, score };
    }
  return found;
}
