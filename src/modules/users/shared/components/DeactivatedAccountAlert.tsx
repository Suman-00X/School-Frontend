import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { api, isApiError } from "@/common/api";
import { useAuth } from "@/common/auth";
import { Alert, Button, useToast } from "@/common/ui";

type DeactivatedDetail = { reason?: string; userId?: string; role?: string };

/* A 409 because the email belongs to a deactivated account (the API names it): its id, or null */
export const deactivatedAccountOf = (error: unknown): string | null => {
  if (!isApiError(error) || error.status !== 409) return null;
  const detail = error.details.find(d => (d as DeactivatedDetail).reason === "DEACTIVATED_ACCOUNT") as DeactivatedDetail | undefined;
  return detail?.userId ?? null;
};

/* Shown under a create form when the email is a deactivated account's: restore that account
   (same email, profile and history) instead of creating a second one */
export function DeactivatedAccountAlert({ error }: { error: unknown }) {
  const { can } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const userId = deactivatedAccountOf(error);
  if (!userId) return null;
  const canRestore = can("users.accounts.restore");

  const restore = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/users/${userId}/restore`, {});
      toast.success(res.message);
      navigate(`/users/${userId}`);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Alert
      tone="warning"
      title="This email belongs to a deactivated account"
      action={
        canRestore && (
          <Button size="sm" icon={<RotateCcw />} loading={busy} onClick={() => void restore()}>
            Restore account
          </Button>
        )
      }
    >
      {canRestore
        ? "Restore it instead of creating a new one: the person gets back their account with its history."
        : "Ask an administrator to restore that account instead of creating a new one."}
    </Alert>
  );
}
