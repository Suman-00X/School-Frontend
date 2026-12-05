import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "./Button";
import { focusFirstInvalid } from "./focus";
import { useEdited, useModal } from "./layers";
import { DISCARD_CHANGES, useUnsavedGuard } from "./unsaved";

type OverlayProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  footer?: ReactNode;
  /* Form-level error or note, shown at the start of the footer (the footer's height never changes) */
  footerStatus?: ReactNode;
  wide?: boolean;
  /* Unsaved input: Escape, a click outside and the close button ask before discarding it, and
     closing the browser tab warns. Default: true once the person has edited a field inside
     (search boxes and [data-dirty-ignore] don't count). Pass false for a panel whose inputs aren't
     data (filters), true/false to follow a form's own state. Buttons the page renders (Cancel,
     Save) call onClose themselves and are not asked about. */
  dirty?: boolean;
  children: ReactNode;
};

/* Close on Escape, a click outside or the X, but ask first when there is unsaved input */
function useGuardedClose(dirty: boolean, onClose: () => void) {
  const confirm = useConfirm();
  /* Navigation is not blocked for a drawer: pages close it and navigate after a save */
  useUnsavedGuard(dirty, { blockNavigation: false });
  const asking = useRef(false);
  return useCallback(async () => {
    if (dirty) {
      if (asking.current) return;
      asking.current = true;
      const ok = await confirm(DISCARD_CHANGES);
      asking.current = false;
      if (!ok) return;
    }
    onClose();
  }, [dirty, onClose, confirm]);
}

/* Side panel for viewing and editing a record */
export function Drawer(props: OverlayProps & { subtitle?: ReactNode }) {
  return props.open ? <DrawerPanel {...props} /> : null;
}

function DrawerPanel({ onClose, title, subtitle, footer, footerStatus, wide, dirty, children }: OverlayProps & { subtitle?: ReactNode }) {
  const panelRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const edited = useEdited(panelRef);
  const requestClose = useGuardedClose(dirty ?? edited, onClose);
  useModal(panelRef, requestClose);
  return createPortal(
    <>
      <div className="overlay" onClick={() => void requestClose()} />
      <aside
        ref={panelRef}
        className={`drawer${wide ? " drawer-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? `${titleId}-sub` : undefined}
        tabIndex={-1}
      >
        <div className="drawer-header">
          <div style={{ minWidth: 0 }}>
            <h2 id={titleId}>{title}</h2>
            {subtitle && (
              <div id={`${titleId}-sub`} className="small muted" style={{ marginTop: 2 }}>
                {subtitle}
              </div>
            )}
          </div>
          <Button variant="ghost" size="sm" icon={<X />} onClick={() => void requestClose()} aria-label="Close" />
        </div>
        <div className="drawer-body">{children}</div>
        {footer && (
          <div className="drawer-footer">
            <FooterStatus>{footerStatus}</FooterStatus>
            {footer}
          </div>
        )}
      </aside>
    </>,
    document.body
  );
}

type DialogProps = OverlayProps & {
  /* Nearly the whole screen: a workspace (e.g. planning a day) rather than a question */
  full?: boolean;
  /* A question that needs an answer (confirm): role alertdialog, described by its body */
  alert?: boolean;
};

export function Dialog(props: DialogProps) {
  return props.open ? <DialogPanel {...props} /> : null;
}

function DialogPanel({ onClose, title, footer, footerStatus, wide, full, alert, dirty, children }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const edited = useEdited(panelRef);
  const requestClose = useGuardedClose(dirty ?? edited, onClose);
  useModal(panelRef, requestClose);
  return createPortal(
    <>
      <div className="overlay overlay-dialog" onClick={() => void requestClose()} />
      <div
        ref={panelRef}
        className={`dialog${wide ? " dialog-wide" : ""}${full ? " dialog-full" : ""}`}
        role={alert ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={alert && children ? `${titleId}-body` : undefined}
        tabIndex={-1}
      >
        <div className="dialog-header">
          <h2 id={titleId}>{title}</h2>
          <Button variant="ghost" size="sm" icon={<X />} onClick={() => void requestClose()} aria-label="Close" />
        </div>
        <div id={`${titleId}-body`} className="dialog-body">
          {children}
        </div>
        {footer && (
          <div className="dialog-footer">
            <FooterStatus>{footerStatus}</FooterStatus>
            {footer}
          </div>
        )}
      </div>
    </>,
    document.body
  );
}

/* The start of a footer: up to two lines (the buttons set the height), always present. When a
   form-level error appears, focus goes to the form's first invalid field, if it has one. */
export function FooterStatus({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = !!children;
  useEffect(() => {
    if (!shown || !ref.current) return;
    if (document.activeElement?.getAttribute("aria-invalid") === "true") return;
    focusFirstInvalid(ref.current.closest(".drawer, .dialog, form, .page"));
  }, [shown]);
  return (
    <div ref={ref} className="footer-status" role={children ? "alert" : undefined} title={typeof children === "string" ? children : undefined}>
      {children}
    </div>
  );
}

/* Actions under a page form: error on the left, buttons on the right, fixed height */
export function FormActions({ error, children }: { error?: ReactNode; children: ReactNode }) {
  return (
    <div className="form-actions-bar">
      <FooterStatus>{error}</FooterStatus>
      <div className="row">{children}</div>
    </div>
  );
}

/* ---- confirm(): every destructive action names the record ---- */

type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  /* Focus Cancel first although the action is not destructive (it repeats something, such as a
     second payment): Enter alone never confirms it */
  focusCancel?: boolean;
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmCtx = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const confirm = useCallback(
    (o: ConfirmOptions) => new Promise<boolean>(resolve => setPending({ ...o, resolve })),
    []
  );
  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  const danger = pending?.tone !== "primary";
  const cancelFirst = danger || !!pending?.focusCancel;
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      {/* Focus starts on Cancel when the action is destructive (or focusCancel), so a stray Enter doesn't confirm it */}
      <Dialog
        open={!!pending}
        alert
        dirty={false}
        onClose={() => close(false)}
        title={pending?.title}
        footer={
          <>
            <Button onClick={() => close(false)} data-autofocus={cancelFirst || undefined}>
              {pending?.cancelLabel ?? "Cancel"}
            </Button>
            <Button variant={danger ? "danger" : "primary"} onClick={() => close(true)} data-autofocus={!cancelFirst || undefined}>
              {pending?.confirmLabel ?? "Confirm"}
            </Button>
          </>
        }
      >
        {pending?.message}
      </Dialog>
    </ConfirmCtx.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmCtx);
  if (!ctx) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return ctx;
}
