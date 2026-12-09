import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/common/auth";
import { HeaderTabs } from "@/common/layout/HeaderTabs";
import { activeLocation, tabTarget, type NavModule } from "../navigation";

/* The header's tabs: the active module's submodules (the ones that don't fit are under More) */
export function ModuleTabs({ module }: { module: NavModule }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { can } = useAuth();
  const active = activeLocation(location.pathname, [module]);
  return (
    <HeaderTabs
      label={module.label}
      tabs={module.tabs.map(t => {
        const current = active?.tab.to === t.to;
        const to = tabTarget(t, can);
        return {
          key: t.to,
          label: t.label,
          active: current,
          onSelect: () => navigate(to),
          render: className => (
            <Link to={to} className={className} aria-current={current ? "page" : undefined}>
              {t.label}
            </Link>
          )
        };
      })}
    />
  );
}
