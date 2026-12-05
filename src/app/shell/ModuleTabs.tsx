import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { useStrip } from "@/common/layout/strip";
import { activeLocation, tabTarget, type NavModule } from "../navigation";

/* The header's tabs: the active module's submodules */
export function ModuleTabs({ module }: { module: NavModule }) {
  const location = useLocation();
  const { can } = useAuth();
  const active = activeLocation(location.pathname, [module]);
  /* On a phone the row scrolls: the current tab is brought into view on every page */
  const stripRef = useStrip<HTMLElement>(`${module.id}:${active?.tab.to}`);
  return (
    <nav className="header-tabs" aria-label={module.label} ref={stripRef}>
      {module.tabs.map(t => {
        const current = active?.tab.to === t.to;
        return (
          <Link
            key={t.to}
            to={tabTarget(t, can)}
            className={`header-tab${current ? " active" : ""}`}
            aria-current={current ? "page" : undefined}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
