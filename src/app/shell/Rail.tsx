import { Fragment, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Ellipsis } from "lucide-react";
import { useAuth } from "@/common/auth";
import { focusFirstMenuItem, menuKeyDown } from "@/common/ui/focus";
import { activeLocation, BRAND_ICON, tabTarget, type NavModule } from "../navigation";
import { useSchoolBrand } from "./useSchoolBrand";
import { YearSwitcher } from "./YearSwitcher";

/* Left of every signed-in page: one tile per module (the drawer on a narrow screen) */
/* Module tiles take at most this share of the rail's height; the rest go under "More" */
const RAIL_SHARE = 0.7;

export function Rail({
  modules,
  activeId,
  narrow,
  railRef,
  inert,
  withTabs = false
}: {
  modules: NavModule[];
  activeId?: string;
  narrow: boolean;
  railRef: RefObject<HTMLElement | null>;
  inert: boolean;
  /* The header shows no tab row: the active module's tabs are listed under it */
  withTabs?: boolean;
}) {
  const location = useLocation();
  const brand = useSchoolBrand();
  const { can } = useAuth();
  const Brand = BRAND_ICON;
  const itemsRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(modules.length);

  /* How many tiles fit: measured from a rendered tile, so the larger text size is counted too */
  useLayoutEffect(() => {
    const rail = railRef.current;
    const items = itemsRef.current;
    if (!rail || !items) return;
    const measure = () => {
      const tile = items.querySelector<HTMLElement>(".rail-item");
      if (!tile) return;
      const gap = parseFloat(getComputedStyle(items).rowGap) || 0;
      const step = tile.offsetHeight + gap;
      setFit(Math.max(1, Math.floor((rail.clientHeight * RAIL_SHARE + gap) / step)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    observer.observe(items);
    return () => observer.disconnect();
  }, [railRef]);

  /* The drawer on a narrow screen lists every module (it scrolls); the rail puts the rest under More */
  const overflowing = !narrow && modules.length > fit;
  const shown = overflowing ? modules.slice(0, fit - 1) : modules;
  const rest = overflowing ? modules.slice(fit - 1) : [];

  return (
    <nav className="rail" id="app-nav" aria-label="Modules" ref={railRef} inert={inert}>
      <div className="rail-head">
        <NavLink
          to="/"
          className="rail-brand"
          title={`${brand.name} (${brand.code})`}
          aria-label={`${brand.name || "School"}: home`}
        >
          {brand.logoUrl ? <img src={brand.logoUrl} alt="" /> : <Brand size={20} />}
        </NavLink>
        {narrow && <span className="rail-school">{brand.name}</span>}
      </div>
      {narrow && <YearSwitcher />}
      <div className="rail-items" ref={itemsRef}>
        {shown.map(m => (
          <Fragment key={m.id}>
            {/* Named in full: on a narrow rail only the icon may show */}
            <NavLink
              to={tabTarget(m.tabs[0]!, can)}
              className={() => `rail-item${m.id === activeId ? " active" : ""}`}
              aria-current={m.id === activeId ? "page" : undefined}
              aria-label={m.label}
            >
              <span className="rail-icon">
                <m.icon />
              </span>
              <span className="rail-label">{m.label}</span>
            </NavLink>
            {withTabs && m.id === activeId && (
              <div className="rail-subitems">
                {m.tabs.map(t => {
                  const current = activeLocation(location.pathname, [m])?.tab.to === t.to;
                  return (
                    <Link
                      key={t.to}
                      to={tabTarget(t, can)}
                      className={`rail-subitem${current ? " active" : ""}`}
                      aria-current={current ? "page" : undefined}
                    >
                      {t.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </Fragment>
        ))}
        {rest.length > 0 && <RailMore modules={rest} activeId={activeId} />}
      </div>
    </nav>
  );
}

/* The modules that don't fit in the rail, in a panel beside it */
function RailMore({ modules, activeId }: { modules: NavModule[]; activeId?: string }) {
  const { can } = useAuth();
  const location = useLocation();
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const holdsActive = modules.some(m => m.id === activeId);
  /* Keyboard: the panel is a menu (focus on the first module, arrows, Escape back to More) */
  const shown = !!anchor;
  useEffect(() => {
    if (shown) focusFirstMenuItem(panelRef.current);
  }, [shown]);

  /* Moving to another page closes the panel (adjusted while rendering, not in an effect) */
  const [seenPath, setSeenPath] = useState(location.pathname);
  if (location.pathname !== seenPath) {
    setSeenPath(location.pathname);
    setAnchor(null);
  }
  useEffect(() => {
    if (!anchor) return;
    const onDoc = (e: MouseEvent) => !wrapRef.current?.contains(e.target as Node) && setAnchor(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && setAnchor(null);
    const onResize = () => setAnchor(null);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [anchor]);

  return (
    <div className="rail-more" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`rail-item${holdsActive || anchor ? " active" : ""}`}
        aria-expanded={!!anchor}
        aria-haspopup="menu"
        onClick={e => setAnchor(anchor ? null : e.currentTarget.getBoundingClientRect())}
        onKeyDown={e => {
          if (!anchor && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setAnchor(e.currentTarget.getBoundingClientRect());
          }
        }}
      >
        <span className="rail-icon">
          <Ellipsis />
        </span>
        <span className="rail-label">More</span>
      </button>
      {anchor && (
        /* Fixed, so the rail's scroll box doesn't clip it; it grows upward from the button's bottom edge */
        <div
          ref={panelRef}
          className="rail-more-panel"
          role="menu"
          aria-label="More modules"
          style={{ left: anchor.right + 8, bottom: Math.max(8, window.innerHeight - anchor.bottom) }}
          onKeyDown={e => menuKeyDown(e, panelRef.current, () => setAnchor(null), buttonRef.current)}
        >
          {modules.map(m => (
            <NavLink
              key={m.id}
              role="menuitem"
              tabIndex={-1}
              to={tabTarget(m.tabs[0]!, can)}
              className={() => `rail-more-item${m.id === activeId ? " active" : ""}`}
              aria-current={m.id === activeId ? "page" : undefined}
              onClick={() => setAnchor(null)}
            >
              <m.icon />
              {m.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}
