/* A drawer or dialog knows it holds unsaved input when the person edits a field inside it: native
   fields fire "input"/"change", and the app's own controls (Select, MultiSelect, TagInput) fire
   this event from their trigger when a choice changes. */
export const EDIT_EVENT = "school:edit";

export function notifyEdit(el: Element | null | undefined) {
  el?.dispatchEvent(new Event(EDIT_EVENT, { bubbles: true }));
}

/* Edits that are not form data: search boxes and anything marked data-dirty-ignore */
export const ignoredEdit = (target: EventTarget | null) =>
  target instanceof Element && (target.matches('input[type="search"]') || !!target.closest("[data-dirty-ignore]"));
