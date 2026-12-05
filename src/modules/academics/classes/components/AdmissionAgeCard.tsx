import { useState } from "react";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiMutation } from "@/common/hooks";
import { Button, Card, Switch, TextInput, useToast } from "@/common/ui";
import { ROLL_POLICY_PATH, updateRollPolicy, type RollNumberPolicy } from "../api/rollNumbers";

/* AUD-059: the admission age rule. A class takes students of its usual age when the year starts
   (Nursery 3, LKG 4, UKG 5, Class n: n + 5) give or take the school's tolerance; off: any age
   from 2. Admission refuses a date of birth outside it, on the date of birth field. */
export function AdmissionAgeCard() {
  const { can } = useAuth();
  const toast = useToast();
  const policy = useApiGet<RollNumberPolicy>(ROLL_POLICY_PATH);
  const save = useApiMutation(updateRollPolicy, { invalidate: [ROLL_POLICY_PATH] });
  const canManage = can("academics.enrollments.managePolicy");
  const saved = policy.data?.ageToleranceYears;
  /* What the person changed (null: shows what is saved) */
  const [draft, setDraft] = useState<{ on: boolean; years: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const on = draft?.on ?? saved !== null;
  const years = draft?.years ?? String(saved ?? 2);
  const setOn = (value: boolean) => setDraft({ on: value, years });
  const setYears = (value: string) => setDraft({ on, years: value });

  const next = on ? Number(years) : null;
  const dirty = saved !== undefined && next !== saved;
  const submit = () => {
    if (on && !/^\d+$/.test(years.trim())) return setError("Give a whole number of years, 0 to 10");
    if (on && Number(years) > 10) return setError("At most 10 years");
    setError(null);
    save.mutate(
      { ageToleranceYears: next },
      {
        onSuccess: res => {
          toast.success(res.message);
          setDraft(null);
        },
        onError: err => toast.error(err)
      }
    );
  };

  return (
    <Card title="Admission age" subtitle="Checks a new student's date of birth against the class">
      <div className="stack">
        <Switch
          label="Check the age on admission"
          checked={on}
          disabled={!canManage || saved === undefined}
          onChange={setOn}
        />
        {on && (
          <TextInput
            label="Years either side of the usual age"
            type="number"
            min={0}
            max={10}
            value={years}
            disabled={!canManage}
            onChange={e => setYears(e.target.value)}
            error={error ?? undefined}
            hint={`Usual age when the year starts: Nursery 3, LKG 4, UKG 5, Class 1 6 … Class 12 17. With ${/^\d+$/.test(years) ? years : "2"}, Class 1 takes ages ${6 - (Number(years) || 0)} to ${6 + (Number(years) || 0)}.`}
          />
        )}
        {canManage && (
          <div className="row">
            <Button size="sm" variant="primary" disabled={!dirty} loading={save.isPending} onClick={submit}>
              Save
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
