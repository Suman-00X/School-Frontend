import { useEffect } from "react";
import { useBlocker } from "react-router-dom";
import { useConfirm } from "./confirm";
import { DISCARD_CHANGES, wouldLoseChanges } from "./unsaved";

/* The app's one navigation blocker (React Router supports one at a time), rendered by the shell:
   any page registered with useUnsavedGuard() that has unsaved work makes leaving it ask first.
   A new hash alone is not leaving. */
export function UnsavedChangesBlocker() {
  const confirm = useConfirm();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search) &&
      wouldLoseChanges(currentLocation, nextLocation)
  );
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    let live = true;
    void confirm(DISCARD_CHANGES).then(ok => {
      if (!live) return;
      if (ok) blocker.proceed();
      else blocker.reset();
    });
    return () => {
      live = false;
    };
  }, [blocker, confirm]);
  return null;
}
