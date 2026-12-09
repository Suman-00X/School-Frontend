import { useState } from "react";
import { errorMessage, isApiError } from "@/common/api";
import { useApiMutation, useSchoolCurrency } from "@/common/hooks";
import { Button, Dialog, Textarea, TextInput, useToast } from "@/common/ui";
import { ROUTES_PATH } from "../../routes/api/routes";
import { FEE_SLABS_PATH, createFeeSlab, updateFeeSlab, type FeeSlab } from "../api/feeSlabs";
import { plural } from "@/common/utils/format";

/* New slab, or editing one. A new fee re-prices every stop on the slab; unpaid transport
   invoices follow when they are next generated or re-priced. */
export function FeeSlabDialog({ open, slab, onClose }: { open: boolean; slab: FeeSlab | null; onClose: () => void }) {
  const toast = useToast();
  const currency = useSchoolCurrency();
  const create = useApiMutation(createFeeSlab, { invalidate: [FEE_SLABS_PATH, ROUTES_PATH] });
  const update = useApiMutation(updateFeeSlab, { invalidate: [FEE_SLABS_PATH, ROUTES_PATH] });
  const [name, setName] = useState("");
  const [fee, setFee] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  /* Fill the fields whenever the dialog opens or is given a slab (while rendering, so the first
     frame already shows them) */
  const [shown, setShown] = useState<{ open: boolean; slab: FeeSlab | null } | null>(null);
  if (!shown || shown.open !== open || shown.slab !== slab) {
    setShown({ open, slab });
    if (open) {
      setName(slab?.name ?? "");
      setFee(slab ? String(slab.monthlyFee) : "");
      setDescription(slab?.description ?? "");
      setErrors({});
      setFormError(null);
    }
  }

  const submit = () => {
    const found: Record<string, string> = {};
    const amount = Number(fee);
    if (!name.trim()) found.name = "Name the slab";
    if (!fee.trim() || !Number.isFinite(amount) || amount < 0) found.monthlyFee = "0 or more";
    else if (Math.round(amount * 100) !== amount * 100) found.monthlyFee = "At most 2 decimals";
    setErrors(found);
    if (Object.keys(found).length) return;
    const body = {
      name: name.trim(),
      monthlyFee: amount,
      ...(description.trim() && { description: description.trim() })
    };
    const handlers = {
      onSuccess: (res: { message: string }) => {
        toast.success(res.message);
        onClose();
      },
      onError: (e: unknown) => {
        if (isApiError(e)) setErrors(e.fieldErrors());
        setFormError(errorMessage(e));
      }
    };
    if (slab) update.mutate({ id: slab.id, ...body }, handlers);
    else create.mutate(body, handlers);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={slab ? `Edit ${slab.name}` : "New fee slab"}
      footerStatus={formError}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} loading={busy}>
            {slab ? "Save" : "Add slab"}
          </Button>
        </>
      }
    >
      <div className="stack">
        <TextInput
          label="Name"
          required
          autoFocus
          maxLength={100}
          placeholder="e.g. Up to 5 km"
          value={name}
          onChange={e => setName(e.target.value)}
          error={errors.name}
        />
        <TextInput
          label={`Monthly fee (${currency})`}
          required
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={fee}
          onChange={e => setFee(e.target.value)}
          error={errors.monthlyFee}
          hint={
            slab?.stops
              ? `${plural(slab.stops, "stop charges", "stops charge")} this fee`
              : "Stops on this slab charge this fee instead of their own"
          }
        />
        <Textarea
          label="Description"
          rows={2}
          maxLength={500}
          value={description}
          onChange={e => setDescription(e.target.value)}
        />
      </div>
    </Dialog>
  );
}
