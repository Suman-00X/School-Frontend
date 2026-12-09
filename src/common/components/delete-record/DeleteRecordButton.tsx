import { Trash2 } from "lucide-react";
import { useApiMutation } from "@/common/hooks";
import { Button, useConfirm, useToast } from "@/common/ui";

/* AUD-052: delete a record created by mistake. Asks first, naming the record; the API refuses
   (409) one that is in use and says what uses it, which is shown as it comes. Once deleted it
   says so and leaves the record's screen (onDeleted) before the lists refresh, and the record
   itself is not fetched again (B11: that 404 replaced the page with "Not found"). */
export function DeleteRecordButton({
  what,
  message,
  remove,
  path,
  invalidate,
  onDeleted,
  disabled,
  title
}: {
  /* "section Class 6-B": used in the question and the button's label */
  what: string;
  /* What deleting means, under the question */
  message?: string;
  remove: () => Promise<{ data: unknown; message: string }>;
  /* The record's API path ("/hr/payroll-runs/r1"): its reads are dropped, not refetched */
  path: string;
  invalidate: string[];
  onDeleted?: () => void;
  disabled?: boolean;
  title?: string;
}) {
  const confirm = useConfirm();
  const toast = useToast();
  const run = useApiMutation(remove, {
    invalidate,
    removes: () => [path],
    onSuccess: res => {
      toast.success(res.message);
      onDeleted?.();
    }
  });
  const ask = async () => {
    const ok = await confirm({
      title: `Delete ${what}?`,
      message: message ?? "Only a record nothing uses yet can be deleted. This cannot be undone.",
      confirmLabel: "Delete"
    });
    if (!ok) return;
    run.mutate(undefined, { onError: err => toast.error(err) });
  };
  return (
    <Button
      variant="danger"
      icon={<Trash2 />}
      loading={run.isPending}
      disabled={disabled}
      title={title}
      onClick={() => void ask()}
    >
      Delete
    </Button>
  );
}
