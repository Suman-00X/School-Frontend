import { useAuth } from "@/common/auth";
import { useApiMutation } from "@/common/hooks";
import { Card, DataTable, Switch, useToast, type Column } from "@/common/ui";
import { formatDate } from "@/common/utils/format";
import { changeChildConsent, useChildConsents, type ConsentState } from "../api/privacy";
import { ConsentBadge } from "./ConsentBadge";
import { segment } from "@/common/api";

/* PO-17 (AUD-034): a parent gives or withdraws each consent for the child; the consent to the
   school processing the child's data at all is changed through the school (a privacy request) */
export function ChildConsents({ studentId, readOnly = false }: { studentId: string; readOnly?: boolean }) {
  const { can } = useAuth();
  const toast = useToast();
  const consents = useChildConsents(studentId);
  const change = useApiMutation(changeChildConsent, { invalidate: [`/me/students/${segment(studentId)}/consents`] });
  const editable = can("portal.privacy.changeConsents") && !readOnly;

  const columns: Column<ConsentState>[] = [
    { key: "label", header: "What for", render: c => c.label },
    { key: "status", header: "Status", render: c => <ConsentBadge status={c.status} /> },
    { key: "at", header: "Since", render: c => (c.at ? formatDate(c.at) : <span className="muted">—</span>) },
    {
      key: "change",
      header: "",
      align: "right",
      render: c =>
        c.changeable && editable ? (
          <Switch
            label={c.status === "GIVEN" ? "Given" : "Not given"}
            checked={c.status === "GIVEN"}
            disabled={change.isPending}
            onChange={given =>
              change.mutate(
                { studentId, purpose: c.purpose, given },
                { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) }
              )
            }
          />
        ) : (
          !c.changeable && <span className="muted">Through the school</span>
        )
    }
  ];

  return (
    <Card
      flush
      title="Consents"
      subtitle="What you allow the school to do with your child's data. A change applies from now; earlier choices are kept as a record."
    >
      <DataTable
        columns={columns}
        rows={consents.data}
        rowKey={c => c.purpose}
        loading={consents.isLoading}
        error={consents.error}
        onRetry={() => void consents.refetch()}
      />
    </Card>
  );
}
