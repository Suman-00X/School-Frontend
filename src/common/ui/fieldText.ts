import type { ReactNode } from "react";

/* The ids a Field gives its label and its message line, from the control's id (htmlFor), so the
   control can point at them: aria-describedby={fieldMessageId(id)} */
export const fieldLabelId = (controlId: string) => `${controlId}-label`;
export const fieldMessageId = (controlId: string) => `${controlId}-msg`;

/* Validation messages are predicates ("is required", "must be a valid email": the API's and many
   forms'), so the field's label is put in front: "First name is required". Anything else is shown
   as written, with a capital letter. */
const PREDICATE = /^(is|are|must|should|cannot|can't|may not|needs?|has|have|was|were)\b/;
export function fieldErrorText(error: string, label?: ReactNode) {
  const text = error.trim();
  if (PREDICATE.test(text)) return `${typeof label === "string" && label.trim() ? label.trim() : "This field"} ${text}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
