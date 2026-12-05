import { useEffect, useState } from "react";
import { onlineManager } from "@tanstack/react-query";
import { Wifi, WifiOff } from "lucide-react";
import { useOnline } from "@/common/hooks/useOnline";
import { EmptyState } from "./Feedback";

/* Floats under the header while the device is offline, and says so briefly when it is back.
   It floats like a toast, so it never moves the page. The live region is always in the DOM so
   screen readers announce the change. */
export function OfflineNotice() {
  const online = useOnline();
  const [back, setBack] = useState(false);
  useEffect(() => {
    let wasOnline = onlineManager.isOnline();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = onlineManager.subscribe(isOnline => {
      clearTimeout(timer);
      setBack(isOnline && !wasOnline);
      if (isOnline && !wasOnline) timer = setTimeout(() => setBack(false), 3000);
      wasOnline = isOnline;
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);
  return (
    <div className="offline-notice-slot" role="status" aria-live="polite" data-live-region>
      {!online ? (
        <div className="offline-notice">
          <WifiOff />
          <span>
            You're offline.
            <span className="offline-notice-more"> Lists load and saves work again when you reconnect.</span>
          </span>
        </div>
      ) : (
        back && (
          <div className="offline-notice is-back">
            <Wifi />
            <span>Back online</span>
          </div>
        )
      )}
    </div>
  );
}

/* In place of a list or card that could not load because the device is offline (never its
   "nothing here" state: there may well be something) */
export function OfflineState({ what = "This" }: { what?: string }) {
  return (
    <EmptyState icon={<WifiOff />} title="You're offline" message={`${what} will load by itself when you reconnect.`} />
  );
}
