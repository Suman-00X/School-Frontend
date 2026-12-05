import { useState } from "react";
import { useApiMutation } from "@/common/hooks";
import { Button, Drawer, Field, RadioGroup, Textarea, useToast } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { REQUEST_TYPES, raisePrivacyRequest, type PrivacyRequestType } from "../api/privacy";

/* AUD-122: ask the school to correct, explain, erase, or take a complaint: a helpdesk ticket in
   "Privacy and data", answered within the school's stated time */
export function PrivacyRequestDrawer({ studentId, onClose }: { studentId?: string; onClose: () => void }) {
  const toast = useToast();
  const [type, setType] = useState<PrivacyRequestType>("CORRECTION");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const raise = useApiMutation(raisePrivacyRequest, { invalidate: ["/me/helpdesk", "/helpdesk"] });

  const submit = () => {
    if (details.trim().length < 5) return setError("Say what should change, or what you are asking for.");
    setError(null);
    raise.mutate(
      { type, details: details.trim(), ...(studentId && { studentId }) },
      {
        onSuccess: res => {
          toast.success(
            `${res.message}${res.data.dueOn ? ` The school answers by ${formatDate(res.data.dueOn)}.` : ""}`
          );
          onClose();
        },
        onError: e => setError(e instanceof Error ? e.message : "The request could not be sent.")
      }
    );
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="A privacy request"
      subtitle="It goes to the school's grievance officer as a helpdesk ticket; you follow it under Helpdesk"
      footerStatus={error}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={raise.isPending} onClick={submit}>
            Send request
          </Button>
        </>
      }
    >
      <div className="stack">
        <Field label="What you ask for" required>
          <RadioGroup
            value={type}
            onChange={setType}
            options={REQUEST_TYPES.map(t => ({ value: t.value, label: t.label, description: t.description }))}
          />
        </Field>
        <Field label="Details" required hint="For a correction: what is wrong and what it should say">
          <Textarea rows={6} maxLength={3000} value={details} onChange={e => setDetails(e.target.value)} />
        </Field>
      </div>
    </Drawer>
  );
}
