import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu as MenuIcon } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useNarrowScreen } from "@/common/hooks/useMediaQuery";
import { Button, PageLoader, UnsavedChangesBlocker } from "@/common/ui";
import { ShellHeaderContext, useShellHeaderSlot } from "@/common/layout/shellHeaderSlot";
import { NotificationBell } from "@/modules/communication";
import { NoticeGate } from "@/modules/privacy";
import { activeLocation, MODULES } from "../navigation";
import { ModuleTabs } from "./ModuleTabs";
import { PageHeading } from "./PageHeading";
import { Rail } from "./Rail";
import { QuickAdd, ShortcutPanel } from "./Shortcuts";
import { UserMenu } from "./UserMenu";
import { YearSwitcher } from "./YearSwitcher";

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
  /* Moving to another page closes the drawer (adjusted while rendering, not in an effect) */
  const [seenPath, setSeenPath] = useState(location.pathname);
  if (location.pathname !== seenPath) {
    setSeenPath(location.pathname);
    setNavOpen(false);
  }
  const { slot, setNode, drilled, tabsHidden } = useShellHeaderSlot();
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

  const modules = MODULES.map(m => ({
    ...m,
    tabs: m.tabs.filter(t => !t.permissions || canAny(...t.permissions))
  })).filter(m => m.tabs.length > 0);
  const active = activeLocation(location.pathname, modules);
  const mainRef = useRef<HTMLElement>(null);
  /* A page with its own row of sections on a phone (a child's pages) drops the module's tab row:
     the header is then one row, and the drawer lists the module's tabs */
  const noTabsRow = narrow && tabsHidden && !drilled;

  return (
    <ShellHeaderContext.Provider value={slot}>
      <div className={`shell${navOpen ? " nav-open" : ""}${noTabsRow ? " no-tabs-row" : ""}`}>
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
        <Rail
          modules={modules}
          activeId={active?.module.id}
          narrow={narrow}
          railRef={railRef}
          inert={narrow && !navOpen}
          withTabs={noTabsRow}
        />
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
            {!drilled && !noTabsRow && active && <ModuleTabs module={active.module} />}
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
