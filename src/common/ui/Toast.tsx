import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { errorMessage } from "@/common/api";
import { ToastContext, type ToastApi, type ToastTone } from "./useToast";

type Toast = { id: number; tone: ToastTone; message: ReactNode };

const ICONS = { success: CheckCircle2, danger: XCircle, warning: AlertTriangle, info: Info };
/* How long a toast stays (AUD-161): an error until it is dismissed, so nobody misses it; the
   others 6 s, paused while the pointer is over the toasts or focus is in them */
const SHOWN_MS = 6000;
let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const paused = useRef(false);

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts(t => t.filter(x => x.id !== id));
  }, []);
  const schedule = useCallback(
    (toast: Toast) => {
      if (toast.tone === "danger" || paused.current) return;
      timers.current.set(
        toast.id,
        setTimeout(() => dismiss(toast.id), SHOWN_MS)
      );
    },
    [dismiss]
  );
  const show = useCallback(
    (message: ReactNode, tone: ToastTone = "info") => {
      const toast = { id: ++seq, tone, message };
      setToasts(t => [...t.slice(-3), toast]);
      schedule(toast);
    },
    [schedule]
  );

  /* Hover or focus pauses every timer; leaving starts them again in full */
  const pause = () => {
    paused.current = true;
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
  };
  const resume = () => {
    paused.current = false;
    for (const toast of toasts) schedule(toast);
  };

  /* A toast pushed out of the stack (more than four) takes its timer with it; with none left
     the pointer can't leave them, so nothing stays paused */
  useEffect(() => {
    if (!toasts.length) paused.current = false;
    const shown = new Set(toasts.map(t => t.id));
    for (const [id, timer] of timers.current)
      if (!shown.has(id)) {
        clearTimeout(timer);
        timers.current.delete(id);
      }
  }, [toasts]);
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: m => show(m, "success"),
      /* Pass the caught error: its API message is shown as is */
      error: e => show(typeof e === "string" ? e : errorMessage(e), "danger"),
      warning: m => show(m, "warning")
    }),
    [show]
  );
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="toasts"
        aria-live="polite"
        data-live-region
        onMouseEnter={pause}
        onMouseLeave={resume}
        onFocus={pause}
        onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) resume();
        }}
      >
        {toasts.map(t => {
          const Icon = ICONS[t.tone];
          return (
            <div key={t.id} className={`toast toast-${t.tone}`} role={t.tone === "danger" ? "alert" : "status"}>
              <Icon />
              <div>{t.message}</div>
              <button className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
