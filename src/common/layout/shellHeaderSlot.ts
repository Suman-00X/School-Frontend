import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/* The slot in the shell's header that a <DrillHeader> fills (see ShellHeader.tsx), and a way for
   a page to drop the module's tab row (useHideModuleTabs) */

export type Slot = { node: HTMLElement | null; claim: () => () => void; hideTabs: () => () => void };

export const ShellHeaderContext = createContext<Slot | null>(null);

export function useShellHeaderSlot() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [claims, setClaims] = useState(0);
  const [hides, setHides] = useState(0);
  /* Stable, so a header claims the slot once while it is mounted */
  const claim = useCallback(() => {
    setClaims(c => c + 1);
    return () => setClaims(c => c - 1);
  }, []);
  const hideTabs = useCallback(() => {
    setHides(c => c + 1);
    return () => setHides(c => c - 1);
  }, []);
  const slot: Slot = useMemo(() => ({ node, claim, hideTabs }), [node, claim, hideTabs]);
  return { slot, setNode, drilled: claims > 0, tabsHidden: hides > 0 };
}

/* While `when` holds, the shell leaves out the module's tab row (its tabs are then listed under
   the module in the menu drawer). For pages with their own row of sections on a phone. */
export function useHideModuleTabs(when: boolean) {
  const hide = useContext(ShellHeaderContext)?.hideTabs;
  useEffect(() => (when ? hide?.() : undefined), [hide, when]);
}
