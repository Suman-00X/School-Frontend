import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { isApiError } from "@/common/api";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { useAuth } from "@/common/auth";
import { useApiMutation, useMoney } from "@/common/hooks";
import { Button, FormActions, useConfirm, useToast } from "@/common/ui";
import { feeStructurePath, hasTooManyDecimals, parseAmount, SETUP_PATHS } from "../../shared";
import {
  createStructure,
  removeStructure,
  STRUCTURES_PATH,
  updateStructure,
  type FeeStructure,
  type StructureInput
} from "../api/feeStructures";
import { useStructureDraft } from "../hooks/useStructureDraft";
import type { PanelErrors } from "../utils/structureForm";
import { itemsInput } from "../utils/itemRows";
import { StructureMainPanels } from "./StructureMainPanels";
import { StructureSidePanels } from "./StructureSidePanels";
import { StructureSummary } from "./StructureSummary";

/* One fee structure's form (a new one when structure is null): validation, saving and removing */
export function StructureEditor({ structure }: { structure: FeeStructure | null }) {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const money = useMoney();
  const { readOnly: archived } = useAcademicYear();
  const canEdit = can("finance.feeStructures.manage") && !archived;
  const draft = useStructureDraft(structure);
  const {
    form,
    items,
    offered,
    defaultId,
    chargesLateFee,
    ruleId,
    kind,
    feeHeadId,
    usage,
    setFrozenByServer,
    patch,
    dirty
  } = draft;
  const [panelErrors, setPanelErrors] = useState<PanelErrors>({});

  const invalidate = [STRUCTURES_PATH, "/finance/invoices"];
  const create = useApiMutation(createStructure, { invalidate });
  const update = useApiMutation(updateStructure, { invalidate });
  const remove = useApiMutation(removeStructure, { invalidate });

  const v = form.values;
  const validate = () => {
    const e: Record<string, string> = {};
    if (!v.name.trim()) e.name = "Enter a name, e.g. Class 6 fees 2026-27";
    if (usage && !feeHeadId) e.feeHeadId = "Pick the fee head its charges are billed under";
    if (!usage && (!structure || patch.items)) {
      items.forEach((r, i) => {
        if (!r.feeHeadId) e[`items.${i}.feeHeadId`] = "Pick a fee head";
        const n = parseAmount(r.amount);
        if (n === null || n <= 0) e[`items.${i}.amount`] = "More than 0";
        else if (hasTooManyDecimals(r.amount)) e[`items.${i}.amount`] = "At most 2 decimals";
      });
    }
    form.setErrors(e);
    const panels: typeof panelErrors = {};
    if (!offered.length) panels.plans = "Offer at least one plan";
    else if (!defaultId || !offered.includes(defaultId)) panels.plans = "Pick the default plan";
    setPanelErrors(panels);
    const ok = !Object.keys(e).length && !Object.keys(panels).length;
    if (!ok) form.setFormError("Please correct the highlighted fields.");
    return ok;
  };

  const onError = (err: unknown) => {
    if (isApiError(err) && err.status === 409 && /items can no longer change/i.test(err.message)) {
      setFrozenByServer(true);
      setPanelErrors({ items: err.message });
      form.setFormError("Items are frozen. Save again to keep the other changes.");
    } else if (
      isApiError(err) &&
      err.status === 409 &&
      /already has a (transport|hostel) fee structure/i.test(err.message)
    ) {
      /* One TRANSPORT and one HOSTEL structure a year (a second would bill everyone twice) */
      form.setFormError(err.message);
    } else if (isApiError(err) && err.status === 409 && /already exists/i.test(err.message)) {
      form.setErrors({ name: err.message });
      form.setFormError(null);
    } else if (isApiError(err) && err.status === 409) {
      /* A plan with invoices from this structure must stay offered (the message names it) */
      setPanelErrors({ plans: err.message });
      form.setFormError(err.message);
    } else if (isApiError(err) && err.status === 422) {
      if (/plan/i.test(err.message)) setPanelErrors({ plans: err.message });
      else if (/late fee/i.test(err.message)) setPanelErrors({ lateFee: err.message });
      else if (/item|fee head/i.test(err.message)) setPanelErrors({ items: err.message });
      form.setFormError(err.message);
    } else form.setServerErrors(err);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    form.setFormError(null);
    setPanelErrors({});
    if (!dirty || !validate()) return;
    if (!structure) {
      const body: StructureInput = {
        name: v.name.trim(),
        ...(usage ? { kind, feeHeadId } : { items: itemsInput(items) }),
        installmentPlanIds: offered,
        defaultInstallmentPlanId: defaultId,
        chargesLateFee
      };
      if (v.classId) body.classId = v.classId;
      if (v.description.trim()) body.description = v.description.trim();
      if (chargesLateFee && ruleId) body.lateFeeRuleId = ruleId;
      create.mutate(body, {
        onSuccess: res => {
          toast.success(res.message);
          navigate(feeStructurePath(res.data.id), { replace: true });
        },
        onError
      });
    } else
      update.mutate(
        { id: structure.id, version: structure.updatedAt, ...patch },
        {
          onSuccess: res => {
            toast.success(res.message);
            form.setFormError(null);
          },
          onError
        }
      );
  };

  const discard = () => {
    draft.discard();
    setPanelErrors({});
  };

  const askRemove = async () => {
    if (!structure) return;
    const ok = await confirm({
      title: `Remove ${structure.name}?`,
      message: `${structure.name} (${structure.class?.className ?? "every class"}${structure.totalAmount === null ? "" : `, ${money(structure.totalAmount)} a year`}) will no longer bill anyone. A structure with invoices can't be removed: cancel them first.`,
      confirmLabel: "Remove structure"
    });
    if (ok)
      remove.mutate(structure.id, {
        onSuccess: res => {
          toast.success(res.message);
          navigate(SETUP_PATHS.feeStructures);
        },
        onError: e => toast.error(e)
      });
  };

  const busy = create.isPending || update.isPending;

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <StructureSummary
        structure={structure}
        usage={usage}
        kind={kind}
        items={items}
        frozen={draft.frozen}
        canEdit={canEdit}
        onRemove={() => void askRemove()}
        removing={remove.isPending}
      />

      <div className="structure-layout">
        <div>
          <StructureMainPanels
            structure={structure}
            draft={draft}
            canEdit={canEdit}
            panelErrors={panelErrors}
            setPanelErrors={setPanelErrors}
          />
        </div>
        <div>
          <StructureSidePanels
            structure={structure}
            draft={draft}
            canEdit={canEdit}
            panelErrors={panelErrors}
            setPanelErrors={setPanelErrors}
          />
        </div>
      </div>
      {canEdit && (
        <FormActions error={form.formError}>
          {structure && (
            <Button onClick={discard} disabled={!dirty || busy}>
              Discard changes
            </Button>
          )}
          <Button type="submit" variant="primary" loading={busy} disabled={!dirty}>
            {structure ? "Save changes" : "Create structure"}
          </Button>
        </FormActions>
      )}
    </form>
  );
}
