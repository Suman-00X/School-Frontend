import { useState } from "react";
import { useAuth } from "@/common/auth";
import { useApiGet, useApiMutation } from "@/common/hooks";
import { Button, Card, RadioGroup, TextInput, useToast } from "@/common/ui";
import {
  ROLL_POLICY_PATH,
  updateRollPolicy,
  type AdmissionNumberSeries,
  type RollNumberPolicy
} from "../api/rollNumbers";

const SERIES: { value: AdmissionNumberSeries; label: string; description: string }[] = [
  {
    value: "YEARLY",
    label: "Per year",
    description: "ADM26-0001: the year it starts in, then a count of that year's admissions"
  },
  { value: "CONTINUOUS", label: "One series", description: "A prefix and one count across the years, like 2019/0461" }
];

const pad = (n: number, width: number) => String(n).padStart(width, "0");

/* AUD-031: how admission numbers are given. A school that moved in with its old numbers
   carries on its own series (the import sets it after the highest number kept). Numbers
   already held are always skipped; a number never changes once given. */
export function AdmissionNumberCard() {
  const { can } = useAuth();
  const toast = useToast();
  const policy = useApiGet<RollNumberPolicy>(ROLL_POLICY_PATH);
  const save = useApiMutation(updateRollPolicy, { invalidate: [ROLL_POLICY_PATH] });
  const canManage = can("academics.enrollments.managePolicy");
  const rule = policy.data?.admissionNumbers;
  /* What the person changed (null: shows what is saved) */
  const [draft, setDraft] = useState<{
    series: AdmissionNumberSeries;
    prefix: string;
    width: string;
    next: string;
  } | null>(null);
  const [errors, setErrors] = useState<{ prefix?: string; width?: string; next?: string }>({});
  const savedNext = rule?.next ? String(Number(rule.next.slice(rule.prefix.length)) || "") : "";
  const view = draft ?? {
    series: rule?.series ?? "YEARLY",
    prefix: rule?.prefix ?? "",
    width: String(rule?.width ?? 4),
    next: savedNext
  };
  const set = (patch: Partial<typeof view>) => setDraft({ ...view, ...patch });
  const continuous = view.series === "CONTINUOUS";
  const dirty =
    !!rule &&
    (view.series !== rule.series ||
      (continuous && (view.prefix !== rule.prefix || view.width !== String(rule.width) || view.next !== savedNext)));
  const example =
    /^\d+$/.test(view.width) && /^\d+$/.test(view.next)
      ? `${view.prefix.toUpperCase()}${pad(Number(view.next), Number(view.width))}`
      : null;

  const submit = () => {
    const found: typeof errors = {};
    if (continuous) {
      if (!/^[A-Za-z0-9/._-]*$/.test(view.prefix)) found.prefix = "Letters, digits and / . _ - only";
      else if (view.prefix.length > 20) found.prefix = "At most 20 characters";
      if (!/^\d+$/.test(view.width) || Number(view.width) < 1 || Number(view.width) > 10)
        found.width = "1 to 10 digits";
      if (!/^\d+$/.test(view.next) || Number(view.next) < 1) found.next = "A whole number, 1 or more";
    }
    setErrors(found);
    if (Object.keys(found).length) return;
    const body = continuous
      ? {
          series: view.series,
          prefix: view.prefix.toUpperCase(),
          width: Number(view.width),
          ...(view.next !== savedNext && { next: Number(view.next) })
        }
      : { series: view.series };
    save.mutate(
      { admissionNumbers: body },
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
    <Card title="Admission numbers" subtitle="How a new student's admission number is made">
      <div className="stack">
        <RadioGroup
          aria-label="Admission-number series"
          options={SERIES}
          value={rule ? view.series : ""}
          disabled={!canManage || !rule || save.isPending}
          title={canManage ? undefined : "Only an administrator or the principal can change the rule"}
          onChange={series => set({ series })}
        />
        {continuous && (
          <div className="form-grid">
            <TextInput
              label="Prefix"
              value={view.prefix}
              maxLength={20}
              disabled={!canManage}
              onChange={e => set({ prefix: e.target.value })}
              error={errors.prefix}
              placeholder="2019/"
            />
            <TextInput
              label="Digits"
              type="number"
              min={1}
              max={10}
              value={view.width}
              disabled={!canManage}
              onChange={e => set({ width: e.target.value })}
              error={errors.width}
            />
            <TextInput
              label="Next number"
              type="number"
              min={1}
              value={view.next}
              disabled={!canManage}
              onChange={e => set({ next: e.target.value })}
              error={errors.next}
              hint={
                example
                  ? `The next admission gets ${example}. Numbers already held are skipped.`
                  : "Numbers already held are skipped."
              }
            />
          </div>
        )}
        {policy.error && (
          <div className="small" style={{ color: "var(--danger)" }}>
            Couldn't load the rule.
          </div>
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
