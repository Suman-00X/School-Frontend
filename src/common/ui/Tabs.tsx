import type { ReactNode } from "react";

export type TabItem = { id: string; label: ReactNode; count?: number; hidden?: boolean };

export function Tabs({ tabs, value, onChange }: { tabs: TabItem[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs
        .filter(t => !t.hidden)
        .map(t => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={t.id === value}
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
