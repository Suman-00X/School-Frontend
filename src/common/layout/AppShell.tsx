import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CaseSensitive, Ellipsis, LogOut, Menu as MenuIcon, Moon, Plus, Sun, UserRound } from "lucide-react";
import { api } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useAcademicYear } from "@/common/academic-year/AcademicYearProvider";
import { useTextSize, useTheme } from "@/common/theme/preferences";
import { useNarrowScreen } from "@/common/hooks/useMediaQuery";
import { Avatar, Badge, Button, DISCARD_CHANGES, hasUnsavedChanges, Menu, MenuItem, PageLoader, roleLabel, Select, UnsavedChangesBlocker, useConfirm } from "@/common/ui";
import { focusFirstMenuItem, menuKeyDown } from "@/common/ui/focus";
import { fullName } from "@/common/utils/format";
import { activeLocation, BRAND_ICON, MODULES, QUICK_ACTIONS, tabTarget, type NavModule } from "@/app/navigation";
import { NotificationBell } from "@/modules/communication";
import { NoticeGate } from "@/modules/privacy";
import { ShellHeaderContext, useShellHeaderSlot } from "./ShellHeader";
import { useStrip } from "./strip";

/* Left: one icon per module. Top: the module's submodule tabs (or a page's drill-in header).
   Right: a thin panel of shortcuts. Every region has a fixed size, so nothing moves the content.
   Narrow screens (phones, tablets, 200 % zoom): the header has two rows, the module's name (or
   the drill-in title) with Quick add, bell and account menu, then the tabs on a row of their own;
   the rail is a drawer behind the menu button with the modules named and the year switcher;
   text size and day/night are in the account menu. */

export function AppShell() {
  const { canAny } = useAuth();
  const location = useLocation();
  const narrow = useNarrowScreen();
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => setNavOpen(false), [location.pathname]);
  const { slot, setNode, drilled } = useShellHeaderSlot();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLElement>(null);
  /* The drawer is open only on a narrow screen (widening the window closes it) */
  const drawerOpen = narrow && navOpen;
  /* Closed with Escape or the backdrop: focus goes back to the menu button once the header is
     no longer inert (a link in the drawer instead moves focus to the new page's heading) */
  const refocusMenu = useRef(false);
  const closeDrawer = useCallback((refocus: boolean) => {
    refocusMenu.current = refocus;
    setNavOpen(false);
  }, []);
  /* Open: focus moves into the drawer, onto the current module; Escape closes it */
  useEffect(() => {
    if (!drawerOpen) {
      if (refocusMenu.current) menuButtonRef.current?.focus();
      refocusMenu.current = false;
      return;
    }
    const rail = railRef.current;
    (rail?.querySelector<HTMLElement>(".rail-item.active") ?? rail?.querySelector<HTMLElement>(".rail-item"))?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".select-pop")) closeDrawer(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  const modules = MODULES.map(m => ({ ...m, tabs: m.tabs.filter(t => !t.permissions || canAny(...t.permissions)) })).filter(
    m => m.tabs.length > 0
  );
  const active = activeLocation(location.pathname, modules);
  const mainRef = useRef<HTMLElement>(null);

  return (
    <ShellHeaderContext.Provider value={slot}>
      <div className={`shell${navOpen ? " nav-open" : ""}`}>
        {/* First stop for Tab: past the rail and header straight to the page */}
        <a
          href="#main-content"
          className="skip-link"
          onClick={e => {
            e.preventDefault();
            mainRef.current?.focus();
          }}
        >
          Skip to content
        </a>
        {/* Closed on a narrow screen it is off-canvas: inert, so Tab never visits it */}
        <Rail modules={modules} activeId={active?.module.id} narrow={narrow} railRef={railRef} inert={narrow && !navOpen} />
        <div className="rail-backdrop" onClick={() => closeDrawer(true)} />
        <header className="header" inert={drawerOpen}>
          <Button
            ref={menuButtonRef}
            variant="ghost"
            icon={<MenuIcon />}
            className="header-menu"
            onClick={() => setNavOpen(o => !o)}
            aria-label="Menu"
            aria-expanded={drawerOpen}
            aria-controls="app-nav"
          />
          {/* Narrow screens: where you are, above the tabs (a drill-in header shows its own title) */}
          {!drilled && active && (
            <span className="header-title" aria-hidden>
              {active.module.label}
            </span>
          )}
          <div className="header-main" ref={setNode}>
            {!drilled && active && <ModuleTabs module={active.module} />}
          </div>
          <div className="header-end">
            {narrow ? <QuickAdd placement="header" /> : <YearSwitcher />}
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <main className="content" id="main-content" ref={mainRef} tabIndex={-1} inert={drawerOpen}>
          <PageHeading fallback={active?.tab.label ?? active?.module.label ?? "Home"} mainRef={mainRef} />
          {/* A page's code loads on its first visit: the shell stays, the content shows a spinner */}
          <Suspense fallback={<PageLoader label="Loading…" />}>
            <Outlet />
          </Suspense>
        </main>
        <UnsavedChangesBlocker />
        {!narrow && <ShortcutPanel />}
        {/* The school's privacy notice, once per version (AUD-034) */}
        <NoticeGate />
      </div>
    </ShellHeaderContext.Provider>
  );
}

/* Every signed-in page: the browser tab reads "<page> · <school>"; a page without its own h1
   gets a hidden one (the shell's name for it); a move to another page scrolls the content to the
   top (not on Back/Forward) and puts focus on the page's heading, so screen readers announce it.
   The page's name is its h1, else the active item of its side list, else its header tab. */
function PageHeading({ fallback, mainRef }: { fallback: string; mainRef: RefObject<HTMLElement | null> }) {
  const brand = useSchoolBrand();
  const location = useLocation();
  const navType = useNavigationType();
  const [heading, setHeading] = useState({ name: fallback, own: true });
  /* Set on navigation: focus goes to the heading once it is on screen (pages load theirs) */
  const wantFocus = useRef(false);

  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const own = document.querySelector<HTMLElement>(".content h1:not([data-shell-h1]), .header h1");
        const side = main.querySelector<HTMLElement>(".sidenav-item.active");
        const name = (own?.getAttribute("data-page-title") || own?.textContent || side?.textContent || fallback).trim();
        document.title = brand.name ? `${name} · ${brand.name}` : name;
        /* Focus to the heading after a navigation, unless the person has moved it since; from
           the stand-in on to the page's own heading when that arrives */
        const stand = main.querySelector<HTMLElement>("[data-shell-h1]");
        const focused = document.activeElement;
        const target = own ?? stand;
        if (target && focused !== target && (wantFocus.current ? focused === main || focused === document.body || focused === stand : own && focused === stand)) {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
          wantFocus.current = false;
        }
        setHeading(h => (h.name === name && h.own === !!own ? h : { name, own: !!own }));
      });
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(main.parentElement ?? main, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [fallback, brand.name, mainRef]);

  /* Another page (not a new filter or tab in the address): top of the page, focus on its heading */
  const pathname = location.pathname;
  const shown = useRef(pathname);
  useEffect(() => {
    /* Not on the first page load (focus starts at the skip link) */
    if (shown.current === pathname) return;
    shown.current = pathname;
    const main = mainRef.current;
    if (!main) return;
    if (navType !== "POP") main.scrollTo({ top: 0 });
    const frame = requestAnimationFrame(() => {
      const focused = document.activeElement;
      /* The new page focused a field itself, or a dialog is open: leave it */
      if (focused && main.contains(focused) && focused.matches("input, textarea, select, [contenteditable='true']")) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const target = document.querySelector<HTMLElement>(".content h1:not([data-shell-h1]), .header h1");
      /* No heading yet: hold focus on the content area until it appears */
      wantFocus.current = !target;
      const to = target ?? main;
      if (!to.hasAttribute("tabindex")) to.setAttribute("tabindex", "-1");
      to.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, navType, mainRef]);

  if (heading.own) return null;
  return (
    <h1 className="sr-only" data-shell-h1 tabIndex={-1}>
      {heading.name}
    </h1>
  );
}

function useSchoolBrand() {
  const { can, session } = useAuth();
  /* Settings are readable by staff roles only; everyone else gets the name from sign-in */
  const settings = useQuery({
    queryKey: ["/administration/settings"],
    enabled: can("administration.settings.read"),
    staleTime: 30 * 60_000,
    queryFn: async () => (await api.get<{ name: string; logoUrl: string | null }>("/administration/settings")).data
  });
  return { name: settings.data?.name ?? session?.school.name ?? "", code: session?.school.code ?? "", logoUrl: settings.data?.logoUrl ?? null };
}

/* Module tiles take at most this share of the rail's height; the rest go under "More" */
const RAIL_SHARE = 0.7;

function Rail({
  modules,
  activeId,
  narrow,
  railRef,
  inert
}: {
  modules: NavModule[];
  activeId?: string;
  narrow: boolean;
  railRef: RefObject<HTMLElement | null>;
  inert: boolean;
}) {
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
        <NavLink to="/" className="rail-brand" title={`${brand.name} (${brand.code})`} aria-label={`${brand.name || "School"}: home`}>
          {brand.logoUrl ? <img src={brand.logoUrl} alt="" /> : <Brand size={20} />}
        </NavLink>
        {narrow && <span className="rail-school">{brand.name}</span>}
      </div>
      {narrow && <YearSwitcher />}
      <div className="rail-items" ref={itemsRef}>
        {shown.map(m => (
          <NavLink key={m.id} to={tabTarget(m.tabs[0]!, can)} className={() => `rail-item${m.id === activeId ? " active" : ""}`} aria-current={m.id === activeId ? "page" : undefined}>
            <span className="rail-icon">
              <m.icon />
            </span>
            <span className="rail-label">{m.label}</span>
          </NavLink>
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

  useEffect(() => setAnchor(null), [location.pathname]);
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

function ModuleTabs({ module }: { module: NavModule }) {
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
          <Link key={t.to} to={tabTarget(t, can)} className={`header-tab${current ? " active" : ""}`} aria-current={current ? "page" : undefined}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

function YearSwitcher() {
  const { canSwitch, years, selected, select, readOnly } = useAcademicYear();
  if (!canSwitch || years.length === 0) return null;
  return (
    <div className="year-switch">
      <Select
        className="select-sm"
        aria-label="Academic year"
        value={selected?.id ?? ""}
        options={years.map(y => ({ value: y.id, label: y.yearName + (y.isCurrent ? " (current)" : y.archivedAt ? " (archived)" : "") }))}
        onChange={e => {
          const y = years.find(x => x.id === e.target.value);
          select(y && !y.isCurrent ? y.id : null);
        }}
      />
      {/* Always rendered so switching years never moves the header */}
      <span className="year-flag" aria-live="polite">
        {readOnly && <Badge tone="warning">Read-only</Badge>}
      </span>
    </div>
  );
}

function UserMenu() {
  const { me, session, signOut } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const { size, toggle: toggleSize } = useTextSize();
  const name = fullName(me?.account ?? session?.user) || "Account";
  return (
    <Menu
      trigger={(toggleMenu, open) => (
        <button className="avatar-button" onClick={toggleMenu} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu" title={name}>
          <Avatar name={name} />
        </button>
      )}
    >
      {close => (
        <>
          <div className="menu-header">
            <div style={{ color: "var(--text)", fontWeight: 600 }}>{name}</div>
            <div>{roleLabel(me?.role ?? session?.user.role)}</div>
            <div>{me?.account.email ?? session?.user.email}</div>
          </div>
          <div className="menu-sep" />
          <MenuItem
            icon={<UserRound />}
            onClick={() => {
              close();
              navigate("/me/account");
            }}
          >
            My account
          </MenuItem>
          {/* The shortcut panel is hidden on narrow screens; its text size and theme switches live here too */}
          <MenuItem icon={<CaseSensitive />} onClick={toggleSize}>
            {size === "large" ? "Normal text size" : "Larger text"}
          </MenuItem>
          <MenuItem icon={theme === "dark" ? <Sun /> : <Moon />} onClick={toggle}>
            {theme === "dark" ? "Day mode" : "Night mode"}
          </MenuItem>
          <div className="menu-sep" />
          <MenuItem
            icon={<LogOut />}
            danger
            onClick={async () => {
              close();
              /* Signing out drops the page's unsaved work too: ask first */
              if (hasUnsavedChanges() && !(await confirm({ ...DISCARD_CHANGES, confirmLabel: "Discard and sign out" }))) return;
              void signOut();
            }}
          >
            Sign out
          </MenuItem>
        </>
      )}
    </Menu>
  );
}

/* "Quick add": the create actions the person may use. In the shortcut panel on wide screens,
   in the header on narrow ones */
function QuickAdd({ placement }: { placement: "panel" | "header" }) {
  const { canAny } = useAuth();
  const navigate = useNavigate();
  const actions = QUICK_ACTIONS.filter(a => canAny(...a.permissions));
  if (!actions.length) return null;
  return (
    <Menu
      align={placement === "panel" ? "side" : "right"}
      trigger={(toggle, open) => (
        <button
          className={placement === "panel" ? "shortcut shortcut-primary" : "header-quick-add"}
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="Quick add"
          title="Quick add"
        >
          <Plus />
        </button>
      )}
    >
      {close => (
        <>
          <div className="menu-header">Quick add</div>
          {actions.map(a => (
            <MenuItem
              key={a.to}
              icon={<a.icon />}
              onClick={() => {
                close();
                navigate(a.to);
              }}
            >
              {a.label}
            </MenuItem>
          ))}
        </>
      )}
    </Menu>
  );
}

function ShortcutPanel() {
  const navigate = useNavigate();
  const { theme, toggle: toggleTheme } = useTheme();
  const { size, toggle: toggleSize } = useTextSize();
  return (
    <aside className="shortcuts" aria-label="Shortcuts">
      <div className="shortcuts-group">
        <QuickAdd placement="panel" />
        <button className="shortcut" onClick={() => navigate("/me/account")} aria-label="My account" title="My account">
          <UserRound />
        </button>
      </div>
      <div className="shortcuts-group">
        <button
          className={`shortcut${size === "large" ? " on" : ""}`}
          onClick={toggleSize}
          aria-pressed={size === "large"}
          aria-label="Larger text"
          title={size === "large" ? "Normal text size" : "Larger text"}
        >
          <CaseSensitive />
        </button>
        <button className="shortcut" onClick={toggleTheme} aria-label={theme === "dark" ? "Day mode" : "Night mode"} title={theme === "dark" ? "Day mode" : "Night mode"}>
          {theme === "dark" ? <Sun /> : <Moon />}
        </button>
      </div>
    </aside>
  );
}
