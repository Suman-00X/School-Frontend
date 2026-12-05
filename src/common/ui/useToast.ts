import { createContext, useContext, type ReactNode } from "react";

export type ToastTone = "success" | "danger" | "warning" | "info";

export type ToastApi = {
  show: (message: ReactNode, tone?: ToastTone) => void;
  success: (message: ReactNode) => void;
  error: (errOrMessage: unknown) => void;
  warning: (message: ReactNode) => void;
};

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
