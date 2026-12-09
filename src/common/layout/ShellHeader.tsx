import { useContext, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import type { TabItem } from "@/common/ui/Tabs";
import { tabIndexOf } from "@/common/ui/focus";
import { HeaderTabs } from "./HeaderTabs";
import { ShellHeaderContext } from "./shellHeaderSlot";

/* The shell's header shows the module's submodule tabs. A page that drills into one record
   (a student, an account, an import) or into an area with its own sections replaces them with
   <DrillHeader back title tabs />, like a settings area: back arrow, title, its own tabs. */

export function DrillHeader({
  back,
  backLabel = "Back",
  title,
  tabs,
  value,
  onChange,
  actions
}: {
  back: string;
  backLabel?: string;
  title: ReactNode;
  tabs?: TabItem[];
  value?: string;
  onChange?: (id: string) => void;
  /* Small actions on the right of the header (keep page actions in the page) */
  actions?: ReactNode;
}) {
  const slot = useContext(ShellHeaderContext);
  const claim = slot?.claim;
  useEffect(() => claim?.(), [claim]);
  if (!slot?.node) return null;
  return createPortal(
    <div className="drill">
      <Link to={back} className="drill-back" aria-label={backLabel} title={backLabel}>
        <ArrowLeft />
      </Link>
      {/* The page's heading: a record page has no other h1 */}
      <h1 className="drill-title" title={typeof title === "string" ? title : undefined}>
        {title}
      </h1>
      {/* The tabs that don't fit are under More; the current one stays in the row */}
      {tabs && (
        <HeaderTabs
          tablist
          tabs={tabs
            .filter(t => !t.hidden)
            .map(t => ({
              key: t.id,
              label: t.label,
              count: t.count,
              active: t.id === value,
              onSelect: () => onChange?.(t.id),
              render: className => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={t.id === value}
                  tabIndex={tabIndexOf(
                    t.id === (tabs.some(x => x.id === value && !x.hidden) ? value : tabs.find(x => !x.hidden)?.id)
                  )}
                  className={className}
                  onClick={() => onChange?.(t.id)}
                >
                  {t.label}
                  {t.count !== undefined && <span className="header-tab-count">{t.count}</span>}
                </button>
              )
            }))}
        />
      )}
      {actions && <div className="drill-actions">{actions}</div>}
    </div>,
    slot.node
  );
}
