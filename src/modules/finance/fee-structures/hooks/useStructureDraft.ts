import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useForm } from "@/common/hooks";
import type { FeeStructure, StructureChanges, StructureKind } from "../api/feeStructures";
import { itemsFrom, itemsInput, newItem, type ItemRow } from "../utils/itemRows";
import { EVERY_CLASS } from "../utils/structureForm";

type Values = { name: string; classId: string; description: string };

/* The editor's draft of one fee structure (or a new one): its fields, what changed since the
   saved structure (the PATCH), and a reset to the saved state */
export function useStructureDraft(structure: FeeStructure | null) {
  const [frozenByServer, setFrozenByServer] = useState(false);
  const frozen = !!structure && (structure.inUse || frozenByServer);

  const initial = useMemo(
    () => ({
      values: {
        name: structure?.name ?? "",
        classId: structure?.classId ?? EVERY_CLASS,
        description: structure?.description ?? ""
      },
      items: structure ? itemsFrom(structure.items) : [newItem()],
      offered: structure?.installmentPlans.map(p => p.id) ?? [],
      defaultId: structure?.defaultInstallmentPlanId ?? "",
      chargesLateFee: structure?.chargesLateFee ?? true,
      ruleId: structure?.lateFeeRuleId ?? "",
      kind: (structure?.kind ?? "CLASS") as StructureKind,
      feeHeadId: structure?.feeHeadId ?? ""
    }),
    [structure]
  );

  const form = useForm<Values>(initial.values);
  const [items, setItems] = useState<ItemRow[]>(initial.items);
  const [offered, setOffered] = useState<string[]>(initial.offered);
  const [defaultId, setDefaultId] = useState(initial.defaultId);
  const [chargesLateFee, setChargesLateFee] = useState(initial.chargesLateFee);
  const [ruleId, setRuleId] = useState(initial.ruleId);
  const [kind, setKind] = useState<StructureKind>(initial.kind);
  const [feeHeadId, setFeeHeadId] = useState(initial.feeHeadId);
  const usage = kind !== "CLASS";

  /* A save brings a new structure: adopt it */
  const adopt = useEffectEvent((next: typeof initial) => {
    form.reset(next.values);
    setItems(next.items);
    setOffered(next.offered);
    setDefaultId(next.defaultId);
    setChargesLateFee(next.chargesLateFee);
    setRuleId(next.ruleId);
    setKind(next.kind);
    setFeeHeadId(next.feeHeadId);
  });
  const previous = useRef(structure?.updatedAt);
  const updatedAt = structure?.updatedAt;
  useEffect(() => {
    if (updatedAt === previous.current) return;
    previous.current = updatedAt;
    adopt(initial);
  }, [initial, updatedAt]);

  /* ---- what changed (PATCH) ---- */
  const v = form.values;
  const itemsChanged = JSON.stringify(itemsInput(items)) !== JSON.stringify(itemsInput(initial.items));
  const plansChanged = [...offered].sort().join() !== [...initial.offered].sort().join();
  const patch: StructureChanges = {};
  if (structure) {
    if (v.name.trim() !== structure.name) patch.name = v.name.trim();
    if (v.description.trim() !== (structure.description ?? "")) patch.description = v.description.trim();
    if (itemsChanged && !frozen && !usage) patch.items = itemsInput(items);
    if (usage && feeHeadId !== initial.feeHeadId && !frozen) patch.feeHeadId = feeHeadId;
    if (plansChanged) patch.installmentPlanIds = offered;
    if (defaultId !== initial.defaultId) patch.defaultInstallmentPlanId = defaultId;
    if (chargesLateFee !== initial.chargesLateFee) patch.chargesLateFee = chargesLateFee;
    if (chargesLateFee && ruleId !== initial.ruleId) patch.lateFeeRuleId = ruleId || null;
  }
  const dirty = !structure || Object.keys(patch).length > 0;

  /* Back to the saved structure (the kind of a saved structure can't change) */
  const discard = () => {
    form.reset(initial.values);
    setItems(initial.items);
    setOffered(initial.offered);
    setDefaultId(initial.defaultId);
    setChargesLateFee(initial.chargesLateFee);
    setRuleId(initial.ruleId);
    setFeeHeadId(initial.feeHeadId);
  };

  return {
    form,
    items,
    setItems,
    offered,
    setOffered,
    defaultId,
    setDefaultId,
    chargesLateFee,
    setChargesLateFee,
    ruleId,
    setRuleId,
    kind,
    setKind,
    feeHeadId,
    setFeeHeadId,
    usage,
    frozen,
    setFrozenByServer,
    patch,
    dirty,
    discard
  };
}

export type StructureDraft = ReturnType<typeof useStructureDraft>;
