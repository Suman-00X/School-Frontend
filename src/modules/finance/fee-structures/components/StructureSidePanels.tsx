import { useEffect, useMemo, useRef } from "react";
import { Card, Field, Select, Switch, type Option } from "@/common/ui";
import { usePlanOptions } from "../../installment-plans";
import { useRuleOptions } from "../../late-fee-rules";
import type { FeeStructure } from "../api/feeStructures";
import type { StructureDraft } from "../hooks/useStructureDraft";
import type { PanelErrors } from "../utils/structureForm";
import { PlansPanel } from "./PlansPanel";

/* A fee structure's offered plans and its late fee */
export function StructureSidePanels({
  structure,
  draft,
  canEdit,
  panelErrors,
  setPanelErrors
}: {
  structure: FeeStructure | null;
  draft: StructureDraft;
  canEdit: boolean;
  panelErrors: PanelErrors;
  setPanelErrors: (update: (p: PanelErrors) => PanelErrors) => void;
}) {
  const { offered, setOffered, defaultId, setDefaultId, chargesLateFee, setChargesLateFee, ruleId, setRuleId } = draft;
  const plans = usePlanOptions(canEdit);
  const rules = useRuleOptions();
  const ruleOptions: Option[] = useMemo(
    () => [
      {
        value: "",
        label: rules.defaultRule ? `School default (${rules.defaultRule.name})` : "School default",
        description: rules.defaultRule ? undefined : "No rule is the school default yet: nothing is charged"
      },
      ...rules.rules.map(r => ({
        value: r.id,
        label: r.name,
        description: r.isDefault ? "The school default" : (r.description ?? undefined)
      }))
    ],
    [rules.rules, rules.defaultRule]
  );
  /* The year's plans; readers see the offered ones as the structure embeds them */
  const planList = canEdit ? plans.plans : (structure?.installmentPlans ?? []);

  /* U6: a new structure in a year with a single plan offers it, as the default (once: unticking it stays) */
  const only = !structure && canEdit && !plans.isLoading && plans.plans.length === 1 ? plans.plans[0]! : null;
  const autoPicked = useRef(false);
  useEffect(() => {
    if (!only || autoPicked.current) return;
    autoPicked.current = true;
    if (offered.length) return;
    setOffered([only.id]);
    setDefaultId(only.id);
  }, [only, offered.length, setOffered, setDefaultId]);

  return (
    <>
      <Card title="Plans" subtitle="How families can pay this structure">
        <PlansPanel
          plans={planList}
          loading={canEdit && plans.isLoading}
          offered={offered}
          defaultId={defaultId}
          readOnly={!canEdit}
          message={panelErrors.plans ?? null}
          onChange={(next, def) => {
            setOffered(next);
            setDefaultId(def);
            setPanelErrors(p => ({ ...p, plans: undefined }));
          }}
        />
      </Card>
      <Card title="Late fee" subtitle="Charged on overdue invoices by the daily run">
        <div className="stack-sm">
          <Field hint={chargesLateFee ? undefined : "Invoices from this structure are never charged a late fee"}>
            <Switch
              label="Charge late fees"
              checked={chargesLateFee}
              disabled={!canEdit}
              onChange={setChargesLateFee}
            />
          </Field>
          <Select
            label="Rule"
            options={ruleOptions}
            value={chargesLateFee ? ruleId : ""}
            onChange={e => setRuleId(e.target.value)}
            disabled={!canEdit || !chargesLateFee}
            required
            error={panelErrors.lateFee}
            hint={rules.allowed ? undefined : "Late-fee rules are not visible to you"}
          />
        </div>
      </Card>
    </>
  );
}
