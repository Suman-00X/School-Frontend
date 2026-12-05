import { useCallback, useEffect, useRef, useState, type ChangeEvent, type SetStateAction } from "react";
import { errorMessage, isApiError } from "@/common/api";
import { focusFirstInvalid } from "@/common/ui/focus";

type Values = Record<string, unknown>;

/* Small form state helper.
   const form = useForm({ firstName: "", email: "" });
   <TextInput {...form.text("firstName")} label="First name" />
   On submit failure: form.setServerErrors(err) maps VALIDATION_ERROR details to fields.
   Server field names can be renamed with a map, e.g. { "user.email": "email" }.
   Setting errors (form.setErrors({...}) on submit, or setServerErrors) moves focus to the first
   invalid field once they are on screen; clearing them with an updater function does not. */
export function useForm<T extends Values>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  /* reset() with no argument goes back to the values the form started with */
  const [initialValues] = useState(initial);
  const [errors, setErrorState] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const focusPending = useRef(false);

  const setErrors = useCallback((next: SetStateAction<Record<string, string>>) => {
    if (typeof next !== "function" && Object.keys(next).length) focusPending.current = true;
    setErrorState(next);
  }, []);
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    focusFirstInvalid();
  }, [errors]);

  const set = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setValues(v => ({ ...v, [key]: value }));
    setErrorState(e => {
      if (!e[key as string]) return e;
      const next = { ...e };
      delete next[key as string];
      return next;
    });
  }, []);

  /* Props for TextInput / Textarea / Select bound to a string field */
  const text = (key: keyof T & string) => ({
    name: key,
    value: (values[key] ?? "") as string,
    error: errors[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      set(key, e.target.value as T[typeof key])
  });

  const setServerErrors = useCallback(
    (err: unknown, fieldMap: Record<string, string> = {}) => {
      if (isApiError(err) && err.isValidation && err.details.length) {
        const mapped: Record<string, string> = {};
        const unplaced: string[] = [];
        for (const d of err.details) {
          const field = fieldMap[d.field] ?? d.field;
          if (field) mapped[field] ??= d.message;
          else unplaced.push(d.message);
        }
        setErrors(mapped);
        setFormError(unplaced.length ? unplaced.join("; ") : "Please correct the highlighted fields.");
        return;
      }
      /* The same wording as toasts: the API's message for 4xx, never server text for 5xx, and the
       cause for offline, unreachable and timed-out saves */
      setFormError(errorMessage(err));
    },
    [setErrors]
  );

  const reset = useCallback(
    (next?: T) => {
      setValues(next ?? initialValues);
      setErrorState({});
      setFormError(null);
    },
    [initialValues]
  );

  return { values, setValues, set, text, errors, setErrors, formError, setFormError, setServerErrors, reset };
}

/* Only the fields that changed, for PATCH bodies. Empty strings become null. */
export function changedFields<T extends Values>(original: Partial<T>, current: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(current) as (keyof T)[]) {
    const now = current[key] === "" ? null : current[key];
    const before = original[key] === "" || original[key] === undefined ? null : original[key];
    if (JSON.stringify(now) !== JSON.stringify(before)) out[key] = now as T[keyof T];
  }
  return out;
}

/* Strip empty strings so optional fields are left out of POST bodies */
export function compact<T extends Values>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj))
    if (v !== "" && v !== undefined && v !== null) out[k as keyof T] = v as T[keyof T];
  return out;
}
