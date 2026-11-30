import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { EDIT_EVENT, ignoredEdit } from "./edits";

/* Open drawers and dialogs, bottom to top. Only the top one answers Escape, so Escape on a
   confirm over a drawer closes the confirm, not both. */
const stack: string[] = [];
export const isTopLayer = (id: string) => stack[stack.length - 1] === id;

/* While mounted: this overlay is a layer (Escape calls onEscape when it is on top) and the page
   behind does not scroll */
export function useLayer(onEscape: () => void) {
  const id = useId();
  const escape = useRef(onEscape);
  useLayoutEffect(() => {
    escape.current = onEscape;
  });
  useEffect(() => {
    stack.push(id);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      /* A list inside (Select) handles its own Escape first and marks it handled */
      if (e.key !== "Escape" || e.defaultPrevented || !isTopLayer(id)) return;
      e.preventDefault();
      escape.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      const at = stack.lastIndexOf(id);
      if (at >= 0) stack.splice(at, 1);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [id]);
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
