import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { onClientEvent } from "@/common/api";

/* While a session refresh is turned away for now (too many requests, API busy) and the client
   waits to try again: a short note floating under the header, like the offline one. The live
   region is always in the DOM so screen readers announce it. */
export function SessionBusyNotice() {
  const [busy, setBusy] = useState(false);
  useEffect(() => onClientEvent(e => e.type === "refresh-busy" && setBusy(e.busy)), []);
  return (
    <div className="offline-notice-slot" role="status" aria-live="polite">
      {busy && (
        <div className="offline-notice">
          <RefreshCw aria-hidden />
          <span>Too many requests, retrying…</span>
        </div>
      )}
    </div>
  );
}
