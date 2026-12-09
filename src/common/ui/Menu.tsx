import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { focusFirstMenuItem, menuKeyDown } from "./focus";

/* A small dropdown: <Menu trigger={(open) => <Button …/>}>{close => …items}</Menu>
   Keyboard (WAI-ARIA menu button): Enter, Space or ArrowDown on the trigger opens it with focus on
   the first item; arrows, Home and End move; Escape closes it and returns to the trigger; Tab
   closes it and goes on from the trigger. Choosing an item that closes the menu returns focus to
   the trigger too. keepMounted: the items stay mounted (hidden) while it is closed, for items
   that open their own dialog (an "Erase data" item with its confirm). */
export function Menu({
  trigger,
  children,
  align = "right",
  keepMounted = false
}: {
  trigger: (toggle: () => void, open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  /* right: below, right edges aligned; left: below, left edges aligned; side: to the left of the trigger */
  align?: "left" | "right" | "side";
  keepMounted?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<CSSProperties>();
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerEl = () => ref.current?.querySelector<HTMLElement>("button, a[href], [tabindex]") ?? null;
  /* An item chosen inside the menu closes it: focus then goes back to the trigger */
  const returnFocus = useRef(false);
  useEffect(() => {
    if (open || !returnFocus.current) return;
    returnFocus.current = false;
    ref.current?.querySelector<HTMLElement>("button, a[href], [tabindex]")?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    returnFocus.current = false;
    const outside = (e: Event) =>
      !ref.current?.contains(e.target as Node) && !menuRef.current?.contains(e.target as Node);
    const onDoc = (e: MouseEvent) => outside(e) && setOpen(false);
    /* Escape while focus is still on the trigger */
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && setOpen(false);
    /* Placed against the viewport, so it would drift: close instead */
    const onMove = (e: Event) => !menuRef.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);
  /* In <body>, fixed to the viewport, so a table's scroll box, a card or a dialog doesn't clip or
     move it; above the trigger when there is no room below */
  useLayoutEffect(() => {
    if (!open || !ref.current || !menuRef.current) return setPlace(undefined);
    const t = ref.current.getBoundingClientRect();
    const height = menuRef.current.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    if (align === "side") {
      setPlace({
        position: "fixed",
        top: Math.max(8, Math.min(t.top, vh - height - 8)),
        right: vw - t.left + 8,
        left: "auto",
        bottom: "auto"
      });
      return;
    }
    const top = t.bottom + 4 + height > vh - 8 && t.top - 4 - height >= 8 ? t.top - 4 - height : t.bottom + 4;
    setPlace({
      position: "fixed",
      top,
      bottom: "auto",
      ...(align === "left" ? { left: t.left, right: "auto" } : { right: vw - t.right, left: "auto" })
    });
  }, [open, align]);
  /* Once placed (it is hidden until then): focus the first item */
  const placed = !!place;
  useEffect(() => {
    if (open && placed) focusFirstMenuItem(menuRef.current);
  }, [open, placed]);
  const onTriggerKey = (e: KeyboardEvent) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp") && e.target === triggerEl()) {
      e.preventDefault();
      setOpen(true);
    }
  };
  return (
    <div className="menu-wrap" ref={ref} onKeyDown={onTriggerKey}>
      {trigger(() => setOpen(o => !o), open)}
      {(open || keepMounted) &&
        createPortal(
          <div
            ref={menuRef}
            className={`menu${align === "left" ? " menu-left" : align === "side" ? " menu-side" : ""}`}
            role="menu"
            hidden={!open}
            style={place ?? { visibility: "hidden" }}
            onKeyDown={e => {
              /* Inside the portal, but React still bubbles it to the wrapper: stop it there */
              e.stopPropagation();
              if (e.key === "Enter" || e.key === " ") returnFocus.current = true;
              menuKeyDown(e, menuRef.current, () => setOpen(false), triggerEl());
            }}
            onClickCapture={() => {
              returnFocus.current = true;
            }}
          >
            {children(() => setOpen(false))}
          </div>,
          document.body
        )}
    </div>
  );
}

export function MenuItem({
  icon,
  children,
  onClick,
  danger,
  disabled
}: {
  icon?: ReactNode;
  children: ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={`menu-item${danger ? " danger" : ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      {icon}
      {children}
    </button>
  );
}
