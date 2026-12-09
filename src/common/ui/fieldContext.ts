import { createContext, useContext, useLayoutEffect } from "react";
import { fieldMessageId } from "./fieldText";

/* A <Field> without htmlFor around a bare control (<Field label="Search"><SearchInput/></Field>):
   the control tells the field its id, so the label points at it (htmlFor) and the field's
   message line describes it. A field with htmlFor, or a wrapped input's own field, provides null. */
export type FieldSlot = { id: string; claim: (controlId: string) => () => void };

export const FieldContext = createContext<FieldSlot | null>(null);

/* For a control that may sit bare inside a Field: the field's message id to describe it with.
   `bare` false: the control renders its own Field (with htmlFor), so it leaves an outer one alone. */
export function useFieldControl(controlId: string, bare = true) {
  const outer = useContext(FieldContext);
  const field = bare ? outer : null;
  const claim = field?.claim;
  useLayoutEffect(() => claim?.(controlId), [claim, controlId]);
  return { inField: !!field, messageId: field ? fieldMessageId(field.id) : undefined };
}
