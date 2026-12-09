import type { ReactNode } from "react";
import { onTablistKeyDown, tabIndexOf } from "./focus";

export type TabItem = { id: string; label: ReactNode; count?: number; hidden?: boolean };

/* Arrow keys, Home and End move between the tabs (focus.ts onTablistKeyDown) */
export function Tabs({ tabs, value, onChange }: { tabs: TabItem[]; value: string; onChange: (id: string) => void }) {
  const shown = tabs.filter(t => !t.hidden);
  /* No tab open (an id not in the list): the first one takes the tab stop */
  const stop = shown.some(t => t.id === value) ? value : shown[0]?.id;
  return (
    <div className="tabs" role="tablist" onKeyDown={onTablistKeyDown}>
      {shown.map(t => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={t.id === value}
          tabIndex={tabIndexOf(t.id === stop)}
          className={`tab${t.id === value ? " active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.count !== undefined && <span className="badge">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
