import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Menu, MenuItem } from "@/common/ui/Menu";
import { onTablistKeyDown } from "@/common/ui/focus";
import { fitTabs } from "./fitTabs";

export type HeaderTab = {
  key: string;
  label: ReactNode;
  count?: number;
  active: boolean;
  /* The tab in the row (a link or a tab button) with the class it gets */
  render: (className: string) => ReactNode;
  /* Picked from the More menu */
  onSelect: () => void;
};

/* Until the More button has been seen once */
const MORE_GUESS = 80;

const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/* The header's row of tabs (a module's submodules, a record's sections). The tabs that don't fit
   go under "More ▾" at the end of the row; the active tab always stays in the row. Every tab is
   measured once at its natural width (all rendered, before paint) whenever the tabs or their
   counts change; a resize fits the row again from those widths. */
export function HeaderTabs({
  tabs,
  label,
  tablist = false
}: {
  tabs: HeaderTab[];
  /* The row is a navigation landmark with this name (a module's tabs) */
  label?: string;
  /* The tabs are tab buttons (role="tab") in a tablist: arrow keys move between them */
  tablist?: boolean;
}) {
  const boxRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const widths = useRef(new Map<string, number>());
  const moreWidth = useRef(MORE_GUESS);
  const signature = tabs.map(t => `${t.key}:${t.count ?? ""}`).join("|");
  const active = tabs.findIndex(t => t.active);
  /* The tabs shown, for this signature; another signature: all of them, to be measured */
  const [fitted, setFitted] = useState<{ signature: string; shown: number[] } | null>(null);
  const all = tabs.map((_, i) => i);
  const shown = fitted?.signature === signature ? fitted.shown : all;
  const visible = active >= 0 && !shown.includes(active) ? [...shown, active].sort((a, b) => a - b) : shown;
  const hidden = all.filter(i => !visible.includes(i));
  /* For the effect, as strings: the tabs' keys and the ones in the row now */
  const keyList = tabs.map(t => t.key).join("\n");
  const inRow = visible.join(",");

  useLayoutEffect(() => {
    const box = boxRef.current;
    const list = listRef.current;
    if (!box || !list) return;
    const keys = keyList.split("\n");
    const rowKeys = inRow.split(",").map(i => keys[Number(i)]);
    const fit = () => {
      /* The tabs in the row are measured; the hidden ones keep the width they had */
      Array.from(list.children).forEach((el, j) => {
        const key = rowKeys[j];
        if (key !== undefined) widths.current.set(key, el.getBoundingClientRect().width);
      });
      const more = box.querySelector<HTMLElement>(":scope > .menu-wrap .header-tab-more");
      if (more) moreWidth.current = more.getBoundingClientRect().width;
      const style = getComputedStyle(box);
      const room = box.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      const next = fitTabs(
        keys.map(k => widths.current.get(k) ?? 0),
        parseFloat(getComputedStyle(list).columnGap) || 0,
        moreWidth.current,
        room,
        active
      );
      setFitted(prev => (prev?.signature === signature && same(prev.shown, next) ? prev : { signature, shown: next }));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [signature, keyList, inRow, active]);

  const Box = label ? "nav" : "div";
  return (
    <Box className="header-tabs" aria-label={label} ref={boxRef as never}>
      <div
        className="header-tabs-list"
        role={tablist ? "tablist" : undefined}
        onKeyDown={tablist ? onTablistKeyDown : undefined}
        ref={listRef}
      >
        {visible.map(i => (
          <Fragment key={tabs[i]!.key}>{tabs[i]!.render(`header-tab${tabs[i]!.active ? " active" : ""}`)}</Fragment>
        ))}
      </div>
      {hidden.length > 0 && (
        <Menu
          trigger={(toggle, open) => (
            <button
              type="button"
              className="header-tab header-tab-more"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={toggle}
            >
              More <ChevronDown aria-hidden />
            </button>
          )}
        >
          {close =>
            hidden.map(i => (
              <MenuItem
                key={tabs[i]!.key}
                onClick={() => {
                  close();
                  tabs[i]!.onSelect();
                }}
              >
                {tabs[i]!.label}
                {tabs[i]!.count !== undefined && <span className="badge menu-item-count">{tabs[i]!.count}</span>}
              </MenuItem>
            ))
          }
        </Menu>
      )}
    </Box>
  );
}
