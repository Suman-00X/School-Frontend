import { useSyncExternalStore } from "react";
import { onlineManager } from "@tanstack/react-query";

/* Whether the browser has a network, as the query layer sees it (it pauses reads while offline
   and resumes them on reconnect), so screens and queries agree */
export function useOnline() {
  return useSyncExternalStore(
    notify => onlineManager.subscribe(notify),
    () => onlineManager.isOnline(),
    () => true
  );
}
