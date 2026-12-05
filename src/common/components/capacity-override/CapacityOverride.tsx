import { useCallback, useRef, useState, type ReactNode } from "react";
import { isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { Button, Dialog, Textarea } from "@/common/ui";

/* AUD-053: a section is full. The API refuses with 409 and a detail on capacityOverrideReason
   naming the section; someone with academics.enrollments.overrideCapacity (an administrator)
   may place the student anyway, with a reason that is kept on the enrollment. */

export type FullSection = { id: string; name: string; capacity: number; enrolled: number };

/* The full section of a refused admission, enrolment, move or promotion, or null */
export function fullSectionOf(err: unknown): FullSection | null {
  if (!isApiError(err) || err.status !== 409) return null;
  const detail = err.details.find(
    d => d.field === "capacityOverrideReason" || d.field.endsWith(".capacityOverrideReason")
  ) as ((typeof err.details)[number] & { section?: FullSection }) | undefined;
  return detail?.section ?? null;
}

type Asking = { section: FullSection; message: string; resolve: (reason: string | null) => void };

/* const capacity = useCapacityOverride();
   onError: async err => { const reason = await capacity.ask(err); if (reason) save({ ...body, capacityOverrideReason: reason }); }
   Render {capacity.dialog}. ask() answers null at once when the error is not a full section or the
   person may not override (show the error as usual then), or when they cancel. */
export function useCapacityOverride(): {
  ask: (err: unknown) => Promise<string | null>;
  dialog: ReactNode;
  canOverride: boolean;
} {
  const { can } = useAuth();
  const canOverride = can("academics.enrollments.overrideCapacity");
  const [asking, setAsking] = useState<Asking | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<Asking | null>(null);

  const ask = useCallback(
    (err: unknown) => {
      const section = fullSectionOf(err);
      if (!section || !canOverride) return Promise.resolve(null);
      return new Promise<string | null>(resolve => {
        const next = { section, message: isApiError(err) ? err.message : "", resolve };
        pending.current = next;
        setReason("");
        setError(null);
        setAsking(next);
      });
    },
    [canOverride]
  );

  const close = (answer: string | null) => {
    pending.current?.resolve(answer);
    pending.current = null;
    setAsking(null);
  };
  const confirm = () => {
    if (!reason.trim()) return setError("Say why the student is placed over the section's capacity.");
    close(reason.trim());
  };

  const dialog = (
    <Dialog
      open={!!asking}
      onClose={() => close(null)}
      title={asking ? `${asking.section.name} is full` : undefined}
      footerStatus={error}
      footer={
        <>
          <Button onClick={() => close(null)}>Cancel</Button>
          <Button variant="primary" onClick={confirm}>
            Place over capacity
          </Button>
        </>
      }
    >
      {asking && (
        <div className="stack">
          <p>
            {asking.section.enrolled} of {asking.section.capacity} seats are taken. As an administrator you can still
            place the student here; the reason is kept with the enrollment. Otherwise cancel and choose another section,
            or raise the section's capacity.
          </p>
          <Textarea
            label="Reason"
            required
            value={reason}
            maxLength={500}
            onChange={e => setReason(e.target.value)}
            placeholder="e.g. Sibling of a pupil in this section"
            data-autofocus
          />
        </div>
      )}
    </Dialog>
  );

  return { ask, dialog, canOverride };
}
