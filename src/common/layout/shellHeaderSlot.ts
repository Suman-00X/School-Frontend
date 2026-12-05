import { createContext, useCallback, useMemo, useState } from "react";

/* The slot in the shell's header that a <DrillHeader> fills (see ShellHeader.tsx) */

export type Slot = { node: HTMLElement | null; claim: () => () => void };

export const ShellHeaderContext = createContext<Slot | null>(null);

export function useShellHeaderSlot() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [claims, setClaims] = useState(0);
  /* Stable, so a header claims the slot once while it is mounted */
  const claim = useCallback(() => {
    setClaims(c => c + 1);
    return () => setClaims(c => c - 1);
  }, []);
  const slot: Slot = useMemo(() => ({ node, claim }), [node, claim]);
  return { slot, setNode, drilled: claims > 0 };
}
