import { useCallback, useEffect, useId, useLayoutEffect, useRef } from "react";

/* Unsaved work. A page with input that would be lost opts in with one line:
     const guard = useUnsavedGuard(dirty);
   While `dirty`, leaving the page inside the app (a tab, the rail, Back, another date or section
   in the address) asks "Discard unsaved changes?" (<UnsavedChangesBlocker> in the shell), and
   closing or reloading the browser tab shows the browser's own warning. A page that navigates
   away right after a successful save, or that asked its own question first, calls
   guard.release() before navigating (its `dirty` is still true until it re-renders).
   Drawers and dialogs guard themselves (see Drawer/Dialog `dirty`). */

type Place = { pathname: string; search: string };
type Source = (from: Place, to: Place) => boolean;
const sources = new Map<string, Source>();

/* Whether going from one address to the other would lose someone's unsaved work */
export const wouldLoseChanges = (from: Place, to: Place) => [...sources.values()].some(blocks => blocks(from, to));

/* Whether any page holds unsaved work now (e.g. before signing out) */
export const hasUnsavedChanges = () => wouldLoseChanges({ pathname: "", search: "" }, { pathname: "/", search: "" });

/* The one wording for every "you'd lose your changes" question */
export const DISCARD_CHANGES = {
  title: "Discard unsaved changes?",
  message: "Your changes haven't been saved and will be lost.",
  confirmLabel: "Discard changes",
  cancelLabel: "Keep editing",
  tone: "danger" as const
};

export type GuardOptions = {
  /* false: only the browser-tab warning (drawers and dialogs, which ask when closed) */
  blockNavigation?: boolean;
  /* false: a new query string (?view=…) keeps the work on screen, only another page loses it */
  blockSearchChanges?: boolean;
};

export function useUnsavedGuard(
  dirty: boolean,
  { blockNavigation = true, blockSearchChanges = true }: GuardOptions = {}
) {
  const id = useId();
  const state = useRef({ dirty, released: false });
  useLayoutEffect(() => {
    state.current.dirty = dirty;
    if (!dirty) state.current.released = false;
  }, [dirty]);
  useEffect(() => {
    if (!blockNavigation) return;
    sources.set(
      id,
      (from, to) =>
        state.current.dirty && !state.current.released && (from.pathname !== to.pathname || blockSearchChanges)
    );
    return () => void sources.delete(id);
  }, [id, blockNavigation, blockSearchChanges]);
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (state.current.released) return;
      e.preventDefault();
      /* Older browsers need returnValue set to show the prompt */
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);
  /* The next navigation is intended (after a save, or after the page asked itself): don't ask */
  const release = useCallback(() => {
    state.current.released = true;
  }, []);
  return { release };
}
