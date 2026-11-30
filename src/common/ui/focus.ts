/* Focus helpers shared by forms and overlays */

/* The open dialog or drawer on top (portals are appended to <body>, so the last one is on top) */
export const topModal = () => {
  const modals = document.querySelectorAll<HTMLElement>('[aria-modal="true"]');
  return modals.length ? modals[modals.length - 1] : null;
};

const visible = (el: HTMLElement) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

/* After a submit that failed validation: focus (and scroll to) the first invalid field in the
   given container, else in the dialog on top, else on the page. False when there is none. */
export function focusFirstInvalid(scope?: Element | null) {
  const root = scope ?? topModal() ?? document;
  const field = [...root.querySelectorAll<HTMLElement>('[aria-invalid="true"]')].find(el => visible(el) && !el.hasAttribute("disabled"));
  if (!field) return false;
  field.focus();
  field.scrollIntoView?.({ block: "nearest" });
  return true;
}
