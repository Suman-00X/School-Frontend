/* Focus helpers shared by forms, overlays and menus */

/* The open dialog or drawer on top (portals are appended to <body>, so the last one is on top) */
export const topModal = () => {
  const modals = document.querySelectorAll<HTMLElement>('[aria-modal="true"]');
  return modals.length ? modals[modals.length - 1] : null;
};

export const isVisible = (el: HTMLElement) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]'
].join(",");

/* What Tab can reach inside `root`, in order */
export const focusablesIn = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => isVisible(el) && !el.closest("[inert]"));

/* The first field to type in (a dialog opening on a form starts there) */
const FIELD =
  'input:not([disabled]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"]),textarea:not([disabled]),select:not([disabled]),.select-trigger:not([disabled])';
export const firstFieldIn = (root: ParentNode | null) =>
  root ? ([...root.querySelectorAll<HTMLElement>(FIELD)].find(isVisible) ?? null) : null;

/* After a submit that failed validation: focus (and scroll to) the first invalid field in the
   given container, else in the dialog on top, else on the page. False when there is none. */
export function focusFirstInvalid(scope?: Element | null) {
  const root = scope ?? topModal() ?? document;
  const field = [...root.querySelectorAll<HTMLElement>('[aria-invalid="true"]')].find(
    el => isVisible(el) && !el.hasAttribute("disabled")
  );
  if (!field) return false;
  field.focus();
  field.scrollIntoView?.({ block: "nearest" });
  return true;
}

/* Menus (role="menu"): arrows, Home and End move between the items; Escape and Tab close it and
   put focus back on the button that opened it (Tab then goes on from there) */
export function menuKeyDown(
  e: { key: string; preventDefault: () => void },
  menu: HTMLElement | null,
  close: () => void,
  trigger: HTMLElement | null
) {
  if (!menu) return;
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')].filter(
    el => isVisible(el) && !el.hasAttribute("disabled")
  );
  const at = items.indexOf(document.activeElement as HTMLElement);
  const move = (i: number) => {
    e.preventDefault();
    items[(i + items.length) % items.length]?.focus({ preventScroll: true });
  };
  switch (e.key) {
    case "ArrowDown":
      return move(at + 1);
    case "ArrowUp":
      return move(at < 0 ? -1 : at - 1);
    case "Home":
      return move(0);
    case "End":
      return move(-1);
    case "Escape":
      e.preventDefault();
      close();
      trigger?.focus();
      return;
    case "Tab":
      close();
      trigger?.focus();
      return;
  }
}

/* The first item of a menu that just opened */
export const focusFirstMenuItem = (menu: HTMLElement | null) =>
  [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    .find(el => isVisible(el) && !el.hasAttribute("disabled"))
    ?.focus({ preventScroll: true });

/* Arrow keys in a tablist (AUD-161), on its onKeyDown: Left and Right move to the previous and
   next tab (wrapping), Home and End to the first and last, and open it. Give the open tab
   tabIndex 0 and the others -1, so Tab enters the list at the open tab and then leaves it. */
const TAB_KEYS: Record<string, (at: number, count: number) => number> = {
  ArrowRight: (at, count) => (at + 1) % count,
  ArrowLeft: (at, count) => (at - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1
};
export const onTablistKeyDown = (e: { key: string; currentTarget: HTMLElement; preventDefault: () => void }) => {
  const move = TAB_KEYS[e.key];
  if (!move) return;
  const tabs = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])')].filter(isVisible);
  const at = tabs.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  const next = tabs[move(at, tabs.length)]!;
  next.focus();
  next.click();
};

/* The tabIndex of a tab in a list handled by onTablistKeyDown */
export const tabIndexOf = (selected: boolean) => (selected ? 0 : -1);
