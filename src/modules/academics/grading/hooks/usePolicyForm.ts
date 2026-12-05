import { useState } from "react";
import type { ResultPolicy } from "../api/resultPolicies";
import { toValues, type PolicyValues } from "../utils/policyForm";

/* The result policy form's values and field errors, with the field binders the tabs use */
export function usePolicyForm(policy: ResultPolicy | null, disabled: boolean) {
  const [values, setValues] = useState<PolicyValues>(() => toValues(policy));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof PolicyValues>(k: K, v: PolicyValues[K]) => {
    setValues(x => ({ ...x, [k]: v }));
    setErrors(({ [k]: _drop, ...rest }) => rest);
  };
  const text = (k: keyof PolicyValues & string) => ({
    value: values[k] as string,
    error: errors[k],
    disabled,
    onChange: (e: { target: { value: string } }) => set(k, e.target.value as never)
  });

  return { values, errors, setErrors, disabled, set, text };
}

export type PolicyForm = ReturnType<typeof usePolicyForm>;
