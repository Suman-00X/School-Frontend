import { useState } from "react";
import { Play } from "lucide-react";
import { useAuth } from "@/common/auth";
import { useApiList, useApiMutation } from "@/common/hooks";
import {
  Alert,
  Button,
  Card,
  DataTable,
  ErrorState,
  Field,
  PageHeader,
  SkeletonBlock,
  Switch,
  TextInput,
  useToast,
  type Column
} from "@/common/ui";
import { formatDateTime } from "@/common/utils/format";
import {
  PURGE_RUNS_PATH,
  runPurge,
  updatePrivacySettings,
  usePrivacySettings,
  type GrievanceContact,
  type PrivacySettings,
  type PrivacySettingsChanges,
  type PurgeRun,
  type RetentionClass
} from "../api/privacy";

const years = (days: number) => (days % 365 === 0 ? `${days / 365} year${days === 365 ? "" : "s"}` : `${days} days`);

/* AUD-016b, AUD-034, AUD-122: the school's consent rules, its privacy contact, and how long each
   kind of data is kept before the nightly purge removes it */
export default function PrivacySettingsPage() {
  const settings = usePrivacySettings();
  if (settings.error) return <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />;
  if (!settings.data) return <SkeletonBlock lines={10} />;
  /* The form starts from the saved settings; a save remounts it with the new ones */
  return <SettingsBody key={settings.data.updatedAt ?? "defaults"} s={settings.data} />;
}

/* A field never set reads as null; the API takes a text ("" clears it) or no field, so an
   untouched empty field is left out instead of sent as null */
const officerBody = (c: Partial<GrievanceContact>): NonNullable<PrivacySettingsChanges["grievanceOfficer"]> => ({
  name: c.name ?? undefined,
  designation: c.designation ?? undefined,
  email: c.email,
  phone: c.phone ?? undefined,
  responseDays: c.responseDays
});

function SettingsBody({ s }: { s: PrivacySettings }) {
  const { can } = useAuth();
  const toast = useToast();
  const editable = can("privacy.settings.update");
  const [days, setDays] = useState<Record<string, string>>(() =>
    Object.fromEntries(s.retention.map(r => [r.key, String(r.days)]))
  );
  const [contact, setContact] = useState<Partial<GrievanceContact>>(() => s.grievanceOfficer ?? {});
  const save = useApiMutation(updatePrivacySettings, { invalidate: ["/privacy/settings"] });
  const runs = useApiList<PurgeRun>(PURGE_RUNS_PATH, { limit: 30 });
  const run = useApiMutation(() => runPurge(), { invalidate: [PURGE_RUNS_PATH] });

  const done = {
    onSuccess: (res: { message: string }) => toast.success(res.message),
    onError: (e: unknown) => toast.error(e)
  };
  const saveRetention = () => {
    const retention: Record<string, number | null> = {};
    for (const r of s.retention.filter(c => c.configurable)) {
      const value = Number(days[r.key]);
      if (Number.isFinite(value) && value !== r.days) retention[r.key] = value === r.defaultDays ? null : value;
    }
    save.mutate({ retention }, done);
  };

  const columns: Column<RetentionClass>[] = [
    {
      key: "label",
      header: "Data",
      render: r => (
        <div>
          <div>{r.label}</div>
          <div className="muted small">{r.description}</div>
        </div>
      )
    },
    {
      key: "days",
      header: "Kept for (days)",
      render: r =>
        r.configurable && editable ? (
          <TextInput
            type="number"
            aria-label={`${r.label}: days`}
            min={r.min ?? undefined}
            max={r.max ?? undefined}
            value={days[r.key] ?? ""}
            style={{ width: 110 }}
            onChange={e => setDays(d => ({ ...d, [r.key]: e.target.value }))}
          />
        ) : (
          years(r.days)
        )
    },
    {
      key: "default",
      header: "Default",
      render: r => (
        <span className="nowrap">
          {years(r.defaultDays)}
          {r.min !== null && (
            <span className="muted small">
              {" "}
              ({years(r.min)} to {years(r.max!)})
            </span>
          )}
        </span>
      )
    }
  ];

  const runColumns: Column<PurgeRun>[] = [
    { key: "createdAt", header: "When", render: r => formatDateTime(r.createdAt) },
    {
      key: "dataClass",
      header: "Data",
      render: r => s.retention.find(c => c.key === r.dataClass)?.label ?? r.dataClass
    },
    { key: "removed", header: "Removed", align: "right", render: r => r.removed },
    { key: "trigger", header: "Run", render: r => (r.trigger === "MANUAL" ? "By hand" : "Nightly") },
    { key: "error", header: "", render: r => r.error && <span className="field-error">{r.error}</span> }
  ];

  return (
    <div className="stack">
      <PageHeader title="Privacy settings" subtitle="Consent rules, the privacy contact and the retention schedule" />
      <Alert tone="info">
        These are product defaults, not legal advice. Confirm the periods and the consent rules with your legal adviser
        and any State or Board rules on school records.
      </Alert>

      <Card title="Consent rules">
        <div className="stack">
          <Switch
            label="Record the parents' consent at admission (an admission without it is refused)"
            checked={s.requireAdmissionConsent}
            disabled={!editable || save.isPending}
            onChange={value => save.mutate({ requireAdmissionConsent: value }, done)}
          />
          <Switch
            label="Government files (UDISE+, APAAR) include only students whose parents consented"
            checked={s.governmentExportRequiresConsent}
            disabled={!editable || save.isPending}
            onChange={value => save.mutate({ governmentExportRequiresConsent: value }, done)}
          />
          <p className="muted small">
            A refused or withdrawn APAAR consent always keeps the student out of the APAAR file.
          </p>
          <Switch
            label="A student's own sign-in needs a parent's consent"
            checked={s.studentLoginNeedsConsent ?? false}
            disabled={!editable || save.isPending}
            onChange={value => save.mutate({ studentLoginNeedsConsent: value }, done)}
          />
          <p className="muted small">
            Off: a refused or withdrawn consent still turns the child's own sign-in off. On: it stays off until a parent
            gives the consent. Parents always follow the child through their own account.
          </p>
        </div>
      </Card>

      <Card
        title="Grievance officer"
        subtitle="Shown to families and staff under My privacy, with the time the school commits to answer in"
        footer={
          editable && (
            <Button
              variant="primary"
              loading={save.isPending}
              onClick={() => save.mutate({ grievanceOfficer: officerBody(contact) }, done)}
            >
              Save contact
            </Button>
          )
        }
      >
        <div className="form-grid">
          {(
            [
              ["name", "Name"],
              ["designation", "Designation"],
              ["email", "Email"],
              ["phone", "Phone"]
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <TextInput
                value={(contact[key] as string | null) ?? ""}
                disabled={!editable}
                onChange={e => setContact(c => ({ ...c, [key]: e.target.value }))}
              />
            </Field>
          ))}
          <Field label="Answers within (days)">
            <TextInput
              type="number"
              min={1}
              max={90}
              value={contact.responseDays ?? ""}
              disabled={!editable}
              onChange={e => setContact(c => ({ ...c, responseDays: Number(e.target.value) }))}
            />
          </Field>
        </div>
      </Card>

      <Card
        flush
        title="Retention schedule"
        subtitle="Every night each kind of data older than its period is removed; statutory records follow their own dates"
        footer={
          editable && (
            <Button variant="primary" loading={save.isPending} onClick={saveRetention}>
              Save periods
            </Button>
          )
        }
      >
        <DataTable columns={columns} rows={s.retention} rowKey={r => r.key} />
      </Card>

      <Card
        flush
        title="Purges"
        actions={
          can("privacy.retention.run") && (
            <Button size="sm" icon={<Play />} loading={run.isPending} onClick={() => run.mutate(undefined, done)}>
              Run now
            </Button>
          )
        }
      >
        <DataTable
          columns={runColumns}
          rows={runs.rows}
          rowKey={r => r.id}
          loading={runs.isLoading}
          error={runs.error}
        />
      </Card>
    </div>
  );
}
