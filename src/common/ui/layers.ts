import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { EDIT_EVENT, ignoredEdit } from "./edits";
import { firstFieldIn, focusablesIn } from "./focus";

/* Open drawers and dialogs, bottom to top. Only the top one answers Escape and keeps Tab inside,
   so Escape on a confirm over a drawer closes the confirm, not both. */
const stack: string[] = [];
export const isTopLayer = (id: string) => stack[stack.length - 1] === id;

/* Everything outside the dialog becomes inert (not focusable, not clickable, hidden from screen
   readers) while it is open, except the live regions (toasts, the offline notice), so their
   announcements still reach the person. Returns the undo. */
function inertOutside(keep: Element[]) {
  const made: Element[] = [];
  const set = (el: Element) => {
    if (el.hasAttribute("inert") || keep.includes(el) || el.matches("script, style, [data-live-region]")) return;
    el.setAttribute("inert", "");
    made.push(el);
  };
  const root = document.getElementById("root");
  for (const el of [...document.body.children]) {
    if (el === root) [...el.children].forEach(set);
    else set(el);
  }
  return () => made.forEach(el => el.removeAttribute("inert"));
}

/* A modal layer (drawer, dialog) while mounted, following the WAI-ARIA dialog pattern:
   - focus moves in: to an element marked data-autofocus, else to whatever the page autofocused,
     else to the first field of the body, else to the panel itself (named by its title);
   - Tab and Shift+Tab cycle inside; the page behind is inert and does not scroll;
   - Escape (when this layer is on top) calls onEscape;
   - on close, focus returns to what had it before (the button that opened it). */
export function useModal(panelRef: RefObject<HTMLElement | null>, onEscape: () => void) {
  const id = useId();
  const escape = useRef(onEscape);
  useLayoutEffect(() => {
    escape.current = onEscape;
  });
  /* Taken while rendering, before a field inside can autofocus */
  const [opener] = useState(() =>
    typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)
  );

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    stack.push(id);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const backdrop = panel.previousElementSibling?.classList.contains("overlay") ? panel.previousElementSibling : null;
    const undoInert = inertOutside([panel, ...(backdrop ? [backdrop] : [])]);

    const preferred = panel.querySelector<HTMLElement>("[data-autofocus]");
    if (preferred) preferred.focus();
    else if (!panel.contains(document.activeElement))
      (firstFieldIn(panel.querySelector(".drawer-body, .dialog-body")) ?? panel).focus();

    const onKey = (e: KeyboardEvent) => {
      if (!isTopLayer(id)) return;
      if (e.key === "Escape") {
        /* A list inside (Select) handles its own Escape first and marks it handled */
        if (e.defaultPrevented) return;
        e.preventDefault();
        escape.current();
        return;
      }
      if (e.key !== "Tab") return;
      const active = document.activeElement as HTMLElement | null;
      /* A Select's list or a menu opened from inside handles its own Tab */
      if (active && !panel.contains(active) && active.closest(".select-pop, .menu")) return;
      const items = focusablesIn(panel);
      if (!items.length) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (!active || !panel.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      const at = stack.lastIndexOf(id);
      if (at >= 0) stack.splice(at, 1);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      undoInert();
      /* Back to the opener; if it is gone (a menu item, a removed row), to the page's main area */
      if (opener?.isConnected && opener !== document.body) opener.focus();
      else if (!document.activeElement || document.activeElement === document.body)
        document.querySelector<HTMLElement>("main")?.focus();
    };
  }, [id, panelRef, opener]);
  return id;
}

/* Whether the person has edited a field inside `ref` since it mounted (see edits.ts) */
export function useEdited(ref: RefObject<HTMLElement | null>) {
  const [edited, setEdited] = useState(false);
  const mark = useCallback((e: Event) => {
    if (!ignoredEdit(e.target)) setEdited(true);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const types = ["input", "change", EDIT_EVENT];
    types.forEach(t => el.addEventListener(t, mark));
    return () => types.forEach(t => el.removeEventListener(t, mark));
  }, [ref, mark]);
  return edited;
}
