import { useState } from "react";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useAcademicYear } from "@/common/academic-year/useAcademicYear";
import { api, segment } from "@/common/api";
import { useApiMutation, useMoney } from "@/common/hooks";
import { Button, Card, DataTable, EmptyState, useConfirm, useToast } from "@/common/ui";
import { enumLabel } from "@/common/utils/format";
import { Amount } from "../../shared/components/FinanceStatus";
import type { Statement } from "../../invoices/api/invoices";
import { AssignPlanDialog } from "../../installment-plans";
import { GrantDialog } from "../../concessions";

/* Student account · Summary: concessions, the installment plan and the year's totals */
export function AccountSummaryTab({
  statement: s,
  studentId,
  name,
  yearId,
  yearName
}: {
  statement: Statement;
  studentId: string;
  name: string;
  yearId: string;
  yearName: string;
}) {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const money = useMoney();
  const [changingPlan, setChangingPlan] = useState(false);
  const [granting, setGranting] = useState(false);
  const revoke = useApiMutation((grantId: string) => api.delete(`/finance/concession-grants/${segment(grantId)}`), {
    invalidate: ["/finance/"]
  });
  const { selected: headerYear, readOnly } = useAcademicYear();
  /* Plan changes act on the header's year (FI-02's dialog), so they are offered for that year only */
  const canAssign = can("finance.installmentPlans.assign") && headerYear?.id === yearId && !readOnly;
  const canConcede = can("finance.concessions.manage");

  const askRevoke = async (c: Statement["concessions"][number]) => {
    const ok = await confirm({
      title: `Revoke ${c.name} for ${name}?`,
      message: `${yearName}'s invoices with nothing paid are recalculated without it. Paid invoices are not changed.`,
      confirmLabel: "Revoke"
    });
    if (ok) revoke.mutate(c.grantId, { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) });
  };

  return (
    <div className="split">
      <Card
        flush
        title="Concessions"
        subtitle={`Granted for ${yearName}. The amount is what they took off the invoices so far.`}
        actions={
          canConcede && (
            <Button size="sm" icon={<Plus />} onClick={() => setGranting(true)}>
              Grant concession
            </Button>
          )
        }
      >
        <DataTable
          rows={s.concessions}
          rowKey={c => c.grantId}
          columns={[
            {
              key: "name",
              header: "Concession",
              render: c => (
                <div>
                  <div>{c.name}</div>
                  <div className="small muted">
                    {enumLabel(c.category)} ·{" "}
                    {c.concessionType === "PERCENT" ? `${c.value}%` : `${money(c.value)} a year`}
                    {c.reason ? ` · ${c.reason}` : ""}
                  </div>
                </div>
              )
            },
            {
              key: "amount",
              header: "Taken off",
              align: "right",
              render: c => <Amount value={c.amount} format={money} />
            },
            {
              key: "actions",
              header: "",
              align: "right",
              width: 48,
              render: c =>
                canConcede ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 />}
                    title="Revoke"
                    aria-label={`Revoke ${c.name}`}
                    onClick={() => void askRevoke(c)}
                  />
                ) : null
            }
          ]}
          empty={
            <EmptyState
              title="No concessions"
              message={`${name || "This student"} pays the full fees in ${yearName}.`}
            />
          }
        />
      </Card>
      <div className="stack">
        <Card
          title="Installment plan"
          actions={
            canAssign && (
              <Button size="sm" icon={<CalendarClock />} onClick={() => setChangingPlan(true)}>
                Change plan
              </Button>
            )
          }
        >
          <p>
            {s.installmentPlan
              ? `${s.installmentPlan.name} (${s.installmentPlan.installmentCount} installments)`
              : "The fee structure's default plan"}
          </p>
        </Card>
        <Card title="Year totals">
          <div className="totals">
            <span>Gross fees</span>
            <span>{money(s.totals.gross)}</span>
            <span>Concessions</span>
            <span>{s.totals.concessions ? money(-s.totals.concessions) : "—"}</span>
            <span>Late fees</span>
            <span>{s.totals.lateFees ? money(s.totals.lateFees) : "—"}</span>
            <span>Late fees waived</span>
            <span>{s.totals.lateFeesWaived ? money(s.totals.lateFeesWaived) : "—"}</span>
            <span className="total-strong">Billed</span>
            <span className="total-strong">{money(s.totals.billed)}</span>
          </div>
        </Card>
      </div>
      {/* The setup pages' dialogs (FI-02, FI-05), prefilled with this student */}
      <AssignPlanDialog
        open={changingPlan}
        onClose={() => setChangingPlan(false)}
        preset={{ studentId, planId: s.installmentPlan?.id ?? null }}
      />
      <GrantDialog open={granting} onClose={() => setGranting(false)} preset={{ studentId }} />
    </div>
  );
}
