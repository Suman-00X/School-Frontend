import { useState, type FormEvent, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { errorMessage, isApiError } from "@/common/api";
import { useApiMutation } from "@/common/hooks";
import { Badge, Button, Drawer, errorCount, FormTabs, useConfirm, useToast } from "@/common/ui";
import { useSubjectOptions } from "../../subjects/api/subjects";
import { useGradeScaleOptions } from "../api/gradeScales";
import {
  createPolicy,
  deletePolicy,
  POLICY_ASSIGNMENTS_PATH,
  RESULT_POLICIES_PATH,
  updatePolicy,
  type ResultPolicy
} from "../api/resultPolicies";
import { usePolicyForm } from "../hooks/usePolicyForm";
import { diff, TAB_KEYS, toBody, toValues, validatePolicy } from "../utils/policyForm";
import {
  AbsencesSection,
  GraceSection,
  GradingSection,
  PassRulesSection,
  RankingSection
} from "./policy/PolicySections";
import { SubjectRules } from "./policy/SubjectRules";

/* AC-06 result policy editor: one long form in tabs, saved together. Read-only without manage.
   Mount it when opened. */
export function PolicyDrawer({
  policy,
  canManage,
  onClose
}: {
  policy: ResultPolicy | null;
  canManage: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const scales = useGradeScaleOptions();
  const subjects = useSubjectOptions();
  const invalidate = [RESULT_POLICIES_PATH, POLICY_ASSIGNMENTS_PATH];
  const create = useApiMutation(createPolicy, { invalidate });
  const update = useApiMutation(updatePolicy, { invalidate });
  const remove = useApiMutation(deletePolicy, { invalidate });
  const form = usePolicyForm(policy, !canManage);
  const { values, errors, setErrors, disabled, set } = form;
  const [formError, setFormError] = useState<ReactNode>(null);
  const [attempt, setAttempt] = useState(0);

  const before = policy ? toBody(toValues(policy)) : null;
  const changes = before ? diff(before, toBody(values)) : null;
  const unchanged = !!changes && Object.keys(changes).length === 0;

  const validate = () => {
    const e = validatePolicy(values);
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    if (!validate()) {
      setAttempt(a => a + 1);
      setFormError("Please correct the highlighted fields.");
      return;
    }
    const done = (res: { message: string }) => {
      toast.success(res.message);
      onClose();
    };
    const onError = (err: unknown) => {
      if (isApiError(err) && err.isValidation) {
        const fe: Record<string, string> = {};
        for (const d of err.details) {
          const key = d.field.startsWith("subjects") ? "subjects" : d.field;
          fe[key] ??= d.message;
        }
        setErrors(fe);
        setAttempt(a => a + 1);
        setFormError("Please correct the highlighted fields.");
      } else if (isApiError(err) && err.status === 409) setErrors({ name: err.message });
      else setFormError(errorMessage(err));
    };
    if (policy) update.mutate({ id: policy.id, ...changes }, { onSuccess: done, onError });
    else create.mutate(toBody(values), { onSuccess: done, onError });
  };

  const askDelete = async () => {
    if (!policy) return;
    const ok = await confirm({
      title: `Delete ${policy.name}?`,
      message: `${policy.name} is removed. A policy still applied to an exam or class can't be deleted: remove those assignments first.${policy.isDefault ? " It is the school default now: results then follow the built-in rules until another default is set." : ""}`,
      confirmLabel: "Delete policy"
    });
    if (ok)
      remove.mutate(policy.id, {
        onSuccess: res => {
          toast.success(res.message);
          onClose();
        },
        onError: err => toast.error(err)
      });
  };

  const tabs = [
    {
      id: "grading",
      label: "Grading",
      errors: errorCount(errors, TAB_KEYS.grading),
      content: <GradingSection form={form} scaleOptions={scales.options} defaultLocked={!!policy?.isDefault} />
    },
    {
      id: "pass",
      label: "Pass rules",
      hint: "A subject passes only when every rule that is on holds.",
      errors: errorCount(errors, TAB_KEYS.pass),
      content: <PassRulesSection form={form} />
    },
    {
      id: "grace",
      label: "Compartment & grace",
      errors: errorCount(errors, TAB_KEYS.grace),
      content: <GraceSection form={form} />
    },
    {
      id: "absences",
      label: "Absences & best of",
      errors: errorCount(errors, TAB_KEYS.absences),
      content: <AbsencesSection form={form} />
    },
    {
      id: "ranking",
      label: "Ranking & rounding",
      errors: errorCount(errors, TAB_KEYS.ranking),
      content: <RankingSection form={form} />
    },
    {
      id: "subjects",
      label: "Subject rules",
      hint: "Optional: per subject, whether it counts (co-scholastic doesn't), its credits for GPA, if it always counts in best-of, and its own minimum %.",
      errors: errorCount(errors, TAB_KEYS.subjects),
      content: (
        <SubjectRules
          rows={values.subjects}
          options={subjects.options}
          disabled={disabled}
          error={errors.subjects}
          onChange={rows => set("subjects", rows)}
        />
      )
    }
  ];

  return (
    <Drawer
      open
      wide
      onClose={onClose}
      title={policy ? policy.name : "New result policy"}
      subtitle={
        policy?.isDefault ? (
          <Badge tone="success">School default</Badge>
        ) : policy ? (
          "Result policy"
        ) : (
          "Starts from the built-in standard rules"
        )
      }
      footerStatus={formError}
      footer={
        canManage ? (
          <>
            {policy && (
              <Button variant="ghost" icon={<Trash2 />} loading={remove.isPending} onClick={() => void askDelete()}>
                Delete
              </Button>
            )}
            <Button onClick={onClose}>Cancel</Button>
            <Button
              type="submit"
              form="policy-form"
              variant="primary"
              loading={create.isPending || update.isPending}
              disabled={unchanged}
            >
              {policy ? "Save changes" : "Create policy"}
            </Button>
          </>
        ) : undefined
      }
    >
      <form id="policy-form" onSubmit={submit} noValidate>
        <FormTabs tabs={tabs} attempt={attempt} />
      </form>
    </Drawer>
  );
}
