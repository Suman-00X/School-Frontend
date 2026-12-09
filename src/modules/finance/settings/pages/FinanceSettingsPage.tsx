/* FI-06 · Finance and payment settings: refund approval limit, and the school's Razorpay keys (BYOK) */
import { useState, type FormEvent } from "react";
import { errorMessage } from "@/common/api";
import { useAuth } from "@/common/auth";
import { useApiMutation, useMoney } from "@/common/hooks";
import {
  Button,
  Card,
  ErrorState,
  FormActions,
  PageHeader,
  RadioGroup,
  SkeletonBlock,
  TextInput,
  useToast,
  useUnsavedGuard
} from "@/common/ui";
import { formatDate, plural, relativeTime } from "@/common/utils/format";
import { PaymentSettingsCard } from "../../payment-settings";
import { formatAmount, hasTooManyDecimals, MoneyInput, parseAmount, UserName } from "../../shared";
import {
  FINANCE_SETTINGS_PATH,
  updateFinanceSettings,
  useFinanceSettings,
  type FinanceSettings,
  type ProrataRule
} from "../api/financeSettings";
import "../../payment-settings/components/paymentSettings.css";

export default function FinanceSettingsPage() {
  const { can } = useAuth();
  return (
    <div className="stack">
      <PageHeader
        title="Settings"
        subtitle="Who approves refunds, how far back a payment may be dated, and how families pay online. Invoice, receipt and refund numbers are set by the system."
      />
      <div className="finance-settings">
        {can("finance.settings.read") && <RefundApprovalCard />}
        {can("finance.settings.read") && <PaymentDatesCard />}
        {can("finance.settings.read") && <ProrataCard />}
        {can("finance.paymentSettings.read") && <PaymentSettingsCard />}
      </div>
    </div>
  );
}

const HELP = "An accountant's refund up to this amount is approved at once. 0: every refund needs an administrator.";

function RefundApprovalCard() {
  const { can } = useAuth();
  const settings = useFinanceSettings();
  const canEdit = can("finance.settings.manage");
  return (
    <Card
      title="Refund approval"
      subtitle={
        settings.data?.updatedAt ? <LastChanged s={settings.data} /> : "Administrators' own refunds never need approval"
      }
    >
      {settings.error ? (
        <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
      ) : !settings.data ? (
        <SkeletonBlock lines={3} />
      ) : (
        <LimitForm settings={settings.data} canEdit={canEdit} />
      )}
    </Card>
  );
}

function LastChanged({ s }: { s: FinanceSettings }) {
  return (
    <>
      Last changed {relativeTime(s.updatedAt)} by <UserName id={s.updatedBy} name={s.updatedByName} />
    </>
  );
}

function LimitForm({ settings, canEdit }: { settings: FinanceSettings; canEdit: boolean }) {
  const toast = useToast();
  const money = useMoney();
  const [text, setText] = useState(String(settings.refundApprovalLimit));
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const update = useApiMutation(updateFinanceSettings, { invalidate: [FINANCE_SETTINGS_PATH] });

  /* A saved (or refetched) limit replaces the text (adjusted while rendering, not in an effect) */
  const [seenLimit, setSeenLimit] = useState(settings.refundApprovalLimit);
  if (settings.refundApprovalLimit !== seenLimit) {
    setSeenLimit(settings.refundApprovalLimit);
    setText(String(settings.refundApprovalLimit));
  }

  const value = parseAmount(text);
  const dirty = value !== settings.refundApprovalLimit;
  useUnsavedGuard(dirty);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (value === null || value < 0) return setError("0 or more");
    if (hasTooManyDecimals(text)) return setError("At most 2 decimals");
    if (value > 100_000_000) return setError("At most 100,000,000");
    setError(null);
    update.mutate(
      { refundApprovalLimit: value },
      { onSuccess: res => toast.success(res.message), onError: err => setFormError(errorMessage(err)) }
    );
  };

  if (!canEdit)
    return (
      <div className="stack-sm">
        <div style={{ fontSize: 20, fontWeight: 600 }} className="amount">
          {settings.refundApprovalLimit > 0
            ? money(settings.refundApprovalLimit)
            : "Every refund needs an administrator"}
        </div>
        <p className="small muted">{HELP} Only an administrator can change it.</p>
      </div>
    );

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <div className="form-grid">
        <MoneyInput
          label="Approved at once up to"
          value={text}
          onChange={e => {
            setText(e.target.value.replace(/[^\d.,]/g, ""));
            setError(null);
          }}
          error={error}
          hint={
            value
              ? `Refunds above ${formatAmount(value)} wait for an administrator`
              : "Every accountant's refund waits for an administrator"
          }
        />
      </div>
      <p className="small muted">{HELP} It applies per payment, or per student's credit.</p>
      <FormActions error={formError}>
        <Button onClick={() => setText(String(settings.refundApprovalLimit))} disabled={!dirty || update.isPending}>
          Discard
        </Button>
        <Button type="submit" variant="primary" loading={update.isPending} disabled={!dirty}>
          Save
        </Button>
      </FormActions>
    </form>
  );
}

const DATES_HELP =
  "Counter payments are dated today unless the cashier picks an earlier day within this many days. Never in the future, never before the invoice was issued. An administrator can record an older date with a reason.";

function PaymentDatesCard() {
  const { can } = useAuth();
  const settings = useFinanceSettings();
  return (
    <Card
      title="Counter payment dates"
      subtitle={settings.data ? `Today at the school: ${formatDate(settings.data.today)}` : " "}
    >
      {settings.error ? (
        <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
      ) : !settings.data ? (
        <SkeletonBlock lines={3} />
      ) : (
        /* Keyed by the saved value: a save (here or elsewhere) starts the form from it again */
        <BackdateForm
          key={settings.data.paymentBackdateDays}
          settings={settings.data}
          canEdit={can("finance.settings.manage")}
        />
      )}
    </Card>
  );
}

function BackdateForm({ settings, canEdit }: { settings: FinanceSettings; canEdit: boolean }) {
  const toast = useToast();
  const [text, setText] = useState(String(settings.paymentBackdateDays));
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const update = useApiMutation(updateFinanceSettings, { invalidate: [FINANCE_SETTINGS_PATH] });

  const value = /^\d+$/.test(text.trim()) ? Number(text.trim()) : null;
  const dirty = value !== settings.paymentBackdateDays;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (value === null || value > 365) return setError("A whole number of days, 0 to 365");
    setError(null);
    update.mutate(
      { paymentBackdateDays: value },
      { onSuccess: res => toast.success(res.message), onError: err => setFormError(errorMessage(err)) }
    );
  };

  if (!canEdit)
    return (
      <div className="stack-sm">
        <div style={{ fontSize: 20, fontWeight: 600 }}>
          {settings.paymentBackdateDays ? `Up to ${plural(settings.paymentBackdateDays, "day")} back` : "Today only"}
        </div>
        <p className="small muted">{DATES_HELP} Only an administrator can change it.</p>
      </div>
    );

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <div className="form-grid">
        <TextInput
          label="Back-dating allowed (days)"
          inputMode="numeric"
          value={text}
          onChange={e => {
            setText(e.target.value.replace(/[^\d]/g, ""));
            setError(null);
          }}
          error={error ?? undefined}
          hint={
            dirty
              ? "0: payments are dated today"
              : `The earliest date a cashier can pick today: ${formatDate(settings.earliestPaymentDate)}`
          }
        />
      </div>
      <p className="small muted">{DATES_HELP}</p>
      <FormActions error={formError}>
        <Button onClick={() => setText(String(settings.paymentBackdateDays))} disabled={!dirty || update.isPending}>
          Discard
        </Button>
        <Button type="submit" variant="primary" loading={update.isPending} disabled={!dirty}>
          Save
        </Button>
      </FormActions>
    </form>
  );
}

const PRORATA_OPTIONS: { value: ProrataRule; label: string; description: string }[] = [
  { value: "FULL_MONTH", label: "Full month", description: "A month used at all is charged in full" },
  { value: "HALF_MONTH", label: "Half month", description: "Half for 15 days or fewer, else in full" },
  { value: "DAILY", label: "By the day", description: "The days used, out of the month's days" },
  { value: "NO_CHARGE", label: "Free", description: "A month used in part is not charged" }
];

/* AUD-032: transport and hostel months a student used only in part (joined or left mid-month) */
function ProrataCard() {
  const { can } = useAuth();
  const toast = useToast();
  const settings = useFinanceSettings();
  const update = useApiMutation(updateFinanceSettings, { invalidate: [FINANCE_SETTINGS_PATH] });
  const canEdit = can("finance.settings.manage");
  return (
    <Card title="Transport and hostel: part months" subtitle="When a student joins, leaves or moves within a month">
      {settings.error ? (
        <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
      ) : !settings.data ? (
        <SkeletonBlock lines={3} />
      ) : (
        <div className="stack-sm">
          <RadioGroup<ProrataRule>
            aria-label="Part months"
            value={settings.data.prorataRule ?? "FULL_MONTH"}
            disabled={!canEdit || update.isPending}
            title={canEdit ? undefined : "Only an administrator can change it"}
            onChange={rule =>
              update.mutate(
                { prorataRule: rule },
                { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) }
              )
            }
            options={PRORATA_OPTIONS}
          />
          <p className="small muted">
            Applies to invoices issued from now on, and to unpaid ones when the student&apos;s transport or hostel stay
            changes.
          </p>
        </div>
      )}
    </Card>
  );
}
